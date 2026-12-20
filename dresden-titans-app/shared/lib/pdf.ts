import { Font, pdf } from "@react-pdf/renderer";

// Helvetica steckt in jedem PDF-Programm, kennt aber nur westeuropäische Zeichen.
// Was ihr fehlt (→, ř, ł), kommt aus Geist (SIL Open Font License, Hinweis in der Datei).
Font.register({ family: "Geist", src: "/fonts/Geist-Regular.ttf" });
// Die eingebaute Silbentrennung ist englisch. Getrennt wird nur, was sonst aus der Spalte liefe.
Font.registerHyphenationCallback((word) => word.match(/.{1,24}/gu) ?? [word]);

export const NAVY = "#122657";
export const PRIMARY = "#3075a5";
export const SLATE = "#3d5179";
export const BOLD = ["Helvetica-Bold", "Geist"];

/** Lädt das PDF herunter. Sonderzeichen im Dateinamen werden ersetzt. */
export async function downloadPdf(document: Parameters<typeof pdf>[0], filename: string) {
  const url = URL.createObjectURL(await pdf(document).toBlob());
  const link = globalThis.document.createElement("a");
  link.href = url;
  link.download = `${filename.replace(/[\\/:*?"<>|]/g, "-")}.pdf`;
  link.click();
  // Safari liest die Datei erst nach dem Klick, sofortiges Freigeben bricht den Download ab
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
