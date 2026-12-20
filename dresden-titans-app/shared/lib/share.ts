/** Teilen-Menü des Geräts, sonst Link der aktuellen Seite kopieren. Gibt die Meldung für den Nutzer zurück. */
export async function shareCurrentPage(title: string): Promise<"" | "Link kopiert" | "Teilen nicht möglich"> {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return "";
    }
    await navigator.clipboard.writeText(url);
    return "Link kopiert";
  } catch (error) {
    // AbortError: Nutzer hat das Teilen-Menü geschlossen
    return error instanceof DOMException && error.name === "AbortError" ? "" : "Teilen nicht möglich";
  }
}
