"use server";

import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "@/lib/r2";
import { auth } from "@clerk/nextjs/server";

// ───────────────────────────────────────────
// KONFIGURATION
// ───────────────────────────────────────────
const ALLOWED_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
  "video/avi",
];
const MAX_FILE_SIZE_MB = 500;
const URL_EXPIRY_SECONDS = 60;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 5;

// ───────────────────────────────────────────
// RATE LIMITING (In-Memory)
// Für Production: Ersetze durch Redis
// ───────────────────────────────────────────
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

function checkRateLimit(userId: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(userId);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count++;
  return { allowed: true };
}

// ───────────────────────────────────────────
// SANITIZING
// ───────────────────────────────────────────
function sanitizeFileName(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_|_$/g, "")
    .substring(0, 100);

  const ext = base.includes(".") ? base.split(".").pop()?.toLowerCase() : "";
  const validExts = ["mp4", "mov", "webm", "mkv", "avi"];

  if (!ext || !validExts.includes(ext)) {
    return `${base}.mp4`;
  }

  return base;
}

// ───────────────────────────────────────────
// TYPEN
// ───────────────────────────────────────────
export interface PresignedUrlResult {
  success: boolean;
  uploadUrl?: string;
  fileUrl?: string;
  error?: string;
  retryAfter?: number;
}

// ───────────────────────────────────────────
// HAUPTFUNKTION
// ───────────────────────────────────────────
export async function getPresignedUrl(
  fileName: string,
  contentType: string,
  fileSize?: number
): Promise<PresignedUrlResult> {
  try {
    // 1. AUTHENTIFIZIERUNG
    /*const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Nicht authentifiziert. Bitte melde dich an." };
    }*/

    const userId = "local-test-user-123"; 

    // 2. RATE LIMITING
    const rateCheck = checkRateLimit(userId);
    if (!rateCheck.allowed) {
      return {
        success: false,
        error: `Zu viele Upload-Versuche. Bitte in ${rateCheck.retryAfter}s erneut versuchen.`,
        retryAfter: rateCheck.retryAfter,
      };
    }

    if (!fileName || fileName.trim().length < 3) {
      return { success: false, error: "Ungültiger Dateiname." };
    }

    if (!ALLOWED_TYPES.includes(contentType)) {
      return {
        success: false,
        error: `Dateityp nicht erlaubt. Erlaubt: ${ALLOWED_TYPES.map((t) => t.replace("video/", "")).join(", ")}`,
      };
    }

    if (fileSize !== undefined && (fileSize <= 0 || fileSize > MAX_FILE_SIZE_MB * 1024 * 1024)) {
      return { success: false, error: `Ungültige Dateigröße. Maximum: ${MAX_FILE_SIZE_MB}MB.` };
    }

    // 4. DATEINAMEN SANITIZEN
    const safeName = sanitizeFileName(fileName);
    // userId ist hier garantiert ein String, da wir es oben geprüft haben
    const uniqueFileName = `${Date.now()}-${userId.slice(0, 8)}-${safeName}`;

    // 5. PRESIGNED URL GENERIEREN
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: uniqueFileName,
      ContentType: contentType,
      Metadata: {
        "user-id": userId,
        "original-name": safeName,
        "content-type": contentType,
        "uploaded-at": new Date().toISOString(),
      },
    });

    const signedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: URL_EXPIRY_SECONDS,
    });

    // 6. ÖFFENTLICHE URL
    const publicDomain = process.env.R2_PUBLIC_DOMAIN;
    if (!publicDomain) {
      console.error("[R2] R2_PUBLIC_DOMAIN fehlt in den Umgebungsvariablen.");
      return { success: false, error: "Server-Konfigurationsfehler. Bitte Admin kontaktieren." };
    }

    return {
      success: true,
      uploadUrl: signedUrl,
      fileUrl: `${publicDomain}/${uniqueFileName}`,
    };

  } catch (error) {
    console.error("[R2 Upload] Kritischer Fehler:", error);

    if (error instanceof Error) {
      if (error.message.includes("NoSuchBucket")) {
        return { success: false, error: "Speicher-Konfiguration fehlerhaft." };
      }
      if (error.message.includes("credentials") || error.message.includes("Credentials")) {
        return { success: false, error: "R2-Anmeldedaten ungültig." };
      }
      if (error.message.includes("R2_PUBLIC_DOMAIN")) {
        return { success: false, error: "Öffentliche Domain nicht konfiguriert." };
      }
    }

    return {
      success: false,
      error: "Upload-URL konnte nicht generiert werden. Bitte später erneut versuchen.",
    };
  }
}
