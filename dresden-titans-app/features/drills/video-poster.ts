import { POSTER_TYPE } from "@/features/drills/validation";

const MAX_WIDTH = 1280;
const TIMEOUT_MS = 10_000;

/**
 * Vorschaubild aus dem Video, im Browser erzeugt: Die Datei liegt dort schon, der Server braucht kein ffmpeg.
 * null, wenn der Browser das Video nicht lesen kann (z. B. HEVC in Firefox). Der Upload geht dann ohne Bild weiter.
 */
export async function createPoster(videoUrl: string): Promise<Blob | null> {
  const video = document.createElement("video");
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const once = (event: string) =>
    new Promise<void>((resolve, reject) => {
      video.addEventListener(event, () => resolve(), { once: true });
      video.addEventListener("error", () => reject(video.error), { once: true });
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });

  try {
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const loaded = once("loadeddata");
    video.src = videoUrl;
    await loaded;

    // Nicht das erste Bild, das ist oft schwarz oder verwackelt
    const seeked = once("seeked");
    video.currentTime = Math.min(1, video.duration / 2);
    await seeked;

    const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, POSTER_TYPE, 0.8));
  } catch (error) {
    console.warn("[createPoster] Kein Vorschaubild:", error);
    return null;
  } finally {
    video.removeAttribute("src");
    video.load(); // gibt den Decoder frei
  }
}
