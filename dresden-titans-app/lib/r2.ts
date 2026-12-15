import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Der Upload muss in dieser Zeit beginnen, er darf danach weiterlaufen
const URL_EXPIRY_SECONDS = 60;

const EXTENSIONS: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
};

type UploadFolder = "videos" | "posters" | "documents";

export interface UploadTarget {
  uploadUrl: string;
  fileUrl: string;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`[R2] ${name} fehlt in den Umgebungsvariablen.`);
  return value;
}

/** Jeder User lädt nur in seinen eigenen Ordner, so lässt sich später prüfen, wem eine Datei gehört */
function userFolder(folder: UploadFolder, userId: string): string {
  return `${folder}/${userId}/`;
}

// new URL: Ein fehlendes https:// fällt so schon vor dem Hochladen auf
function publicUrl(key: string): string {
  return new URL(`/${key}`, requiredEnv("R2_PUBLIC_DOMAIN")).href;
}

let client: S3Client | undefined;

// Erst beim ersten Upload, damit `next build` ohne Zugangsdaten läuft
function getClient(): S3Client {
  return (client ??= new S3Client({
    region: "auto",
    // Sonst steckt im Upload-Link die Prüfsumme einer leeren Datei, und der Upload aus dem Browser scheitert
    requestChecksumCalculation: "WHEN_REQUIRED",
    endpoint: requiredEnv("R2_ENDPOINT"),
    credentials: {
      accessKeyId: requiredEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("R2_SECRET_ACCESS_KEY"),
    },
  }));
}

/** Link, über den der Browser genau diese eine Datei direkt zu R2 laden darf. Format und Größe vorher prüfen. */
export async function createUploadTarget(
  folder: UploadFolder,
  userId: string,
  { type, size }: { type: string; size: number }
): Promise<UploadTarget> {
  const key = `${userFolder(folder, userId)}${randomUUID()}.${EXTENSIONS[type]}`;
  const fileUrl = publicUrl(key);
  const uploadUrl = await getSignedUrl(
    getClient(),
    new PutObjectCommand({
      Bucket: requiredEnv("R2_BUCKET_NAME"),
      Key: key,
      ContentType: type,
      ContentLength: size,
    }),
    {
      expiresIn: URL_EXPIRY_SECONDS,
      // Mit unterschreiben, sonst ließe sich über den Link jede Datei in jeder Größe hochladen
      signableHeaders: new Set(["content-type", "content-length"]),
    }
  );
  return { uploadUrl, fileUrl };
}

/** Stammt die Adresse aus einem Upload dieses Users? */
export function isOwnUpload(url: string, folder: UploadFolder, userId: string): boolean {
  return url.startsWith(publicUrl(userFolder(folder, userId)));
}
