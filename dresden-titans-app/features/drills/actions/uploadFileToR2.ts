"use server";

import { z } from "zod";
import { createUploadTarget, type UploadTarget } from "@/shared/lib/r2";
import { actionError, getCurrentUser, isLockedOut, requireUser } from "@/features/auth/auth";
import { pdfFileError } from "@/features/resources/resources";
import { getSystemSettings } from "@/features/admin/system-settings";
import { parseRole, roleHas } from "@/features/auth/roles";
import { posterFileError, videoFileError } from "@/features/drills/validation";
import { MAINTENANCE_MESSAGE } from "@/features/drills/types";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 5;

// ponytail: zählt je Server-Prozess, bei mehreren Instanzen gemeinsamen Speicher (z. B. Redis) nehmen
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

/** Sekunden bis zum nächsten erlaubten Versuch, 0 = erlaubt */
function secondsToWait(userId: string): number {
  const now = Date.now();
  const entry = rateLimitStore.get(userId);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return 0;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) return Math.ceil((entry.resetAt - now) / 1000);
  entry.count++;
  return 0;
}

interface FileInfo {
  type: string;
  size: number;
}

export type UploadTargetsResult =
  | { success: true; video: UploadTarget; poster: UploadTarget | null }
  | { success: false; error: string };

/** Upload-Links für ein Video und sein Vorschaubild. Die Dateien selbst gehen nie durch den Server. */
export async function getUploadTargets(video: FileInfo, poster: FileInfo | null): Promise<UploadTargetsResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Nicht authentifiziert. Bitte melde dich an." };
    if (await isLockedOut(user)) return { success: false, error: MAINTENANCE_MESSAGE };
    if (!roleHas(parseRole(user.role), "CAN_UPLOAD")) {
      return { success: false, error: "Deine Rolle darf keine Videos hochladen." };
    }

    const fileError = videoFileError(video, (await getSystemSettings()).maxUploadSizeMB) ?? (poster && posterFileError(poster));
    if (fileError) return { success: false, error: fileError };

    const wait = secondsToWait(user.id);
    if (wait > 0) return { success: false, error: `Zu viele Upload-Versuche. Bitte in ${wait} s erneut versuchen.` };

    return {
      success: true,
      video: await createUploadTarget("videos", user.id, video),
      poster: poster && (await createUploadTarget("posters", user.id, poster)),
    };
  } catch (error) {
    // Der Link entsteht ohne Anfrage an R2: Hier landen vor allem fehlende Umgebungsvariablen
    console.error("[getUploadTargets] Fehler:", error);
    return { success: false, error: "Der Upload konnte nicht vorbereitet werden. Bitte versuche es später erneut." };
  }
}

const fileInfoSchema = z.object({ type: z.string(), size: z.number() });

export type PdfUploadTargetResult = { success: true; target: UploadTarget } | { success: false; error: string };

/** Upload-Link für ein PDF bei Resources und Fortbildungen. Nur Admins, die Datei geht nie durch den Server. */
export async function getPdfUploadTarget(file: FileInfo): Promise<PdfUploadTargetResult> {
  try {
    const user = await requireUser("CAN_ADMIN");
    const parsed = fileInfoSchema.safeParse(file);
    if (!parsed.success) return { success: false, error: "Ungültige Datei." };
    const fileError = pdfFileError(parsed.data);
    if (fileError) return { success: false, error: fileError };

    const wait = secondsToWait(user.id);
    if (wait > 0) return { success: false, error: `Zu viele Upload-Versuche. Bitte in ${wait} s erneut versuchen.` };

    return { success: true, target: await createUploadTarget("documents", user.id, parsed.data) };
  } catch (error) {
    return { success: false, error: actionError("getPdfUploadTarget", error, "Der Upload konnte nicht vorbereitet werden. Bitte versuche es später erneut.") };
  }
}
