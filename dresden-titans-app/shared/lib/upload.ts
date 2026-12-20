// Läuft im Browser: Upload direkt zu R2 über einen Link aus lib/actions/uploadFileToR2.ts

/** Mit XMLHttpRequest, weil fetch keinen Fortschritt beim Hochladen meldet */
export function uploadFile(url: string, file: Blob, signal: AbortSignal, onProgress?: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", file.type);
    request.upload.onprogress = ({ loaded, total }) => onProgress?.(Math.floor((loaded / total) * 100));
    request.onload = () =>
      request.status >= 200 && request.status < 300 ? resolve() : reject(new Error(`Upload: HTTP ${request.status}`));
    request.onerror = () => reject(new Error("Upload: keine Verbindung"));
    request.onabort = () => reject(signal.reason);
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file);
  });
}
