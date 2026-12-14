// Markiert Suchtreffer in Texten. Läuft in JavaScript statt über ts_headline, weil das
// keine Wortteile kennt ("wurf" in "Sprungwurf") und HTML liefert, das man erst absichern müsste.

/** Klein und ohne Umlautpunkte, wie die Wortstämme von Postgres. Die Länge bleibt gleich. */
const fold = (text: string) =>
  text.replace(/[A-ZÄÖÜäöü]/g, (char) => {
    const lower = char.toLowerCase();
    return { ä: "a", ö: "o", ü: "u" }[lower] ?? lower;
  });

/** Suchwörter und ihre Stämme. Füllwörter (ohne Stamm) nur, wenn es nichts anderes gibt. */
export function highlightTerms(words: { word: string; stems: string[] }[]): string[] {
  const relevant = words.filter(({ stems }) => stems.length > 0);
  const terms = (relevant.length ? relevant : words).flatMap(({ word, stems }) => {
    const folded = fold(word);
    // Aus "1-gegen-1" macht Postgres auch den Stamm "1", der würde jede Eins markieren
    return [folded, ...stems.filter((stem) => stem.length > 1 && folded.startsWith(stem))];
  });
  // Längste zuerst, damit "wurfe" vor "wurf" greift
  return [...new Set(terms)].sort((a, b) => b.length - a.length);
}

/** Zerlegt den Text: Jeder zweite Teil (ungerader Index) ist ein Treffer */
export function splitHighlight(text: string, terms: string[]): string[] {
  if (terms.length === 0) return [text];
  const pattern = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const parts: string[] = [];
  let end = 0;
  for (const { 0: match, index } of fold(text).matchAll(new RegExp(pattern, "g"))) {
    parts.push(text.slice(end, index), text.slice(index, index + match.length));
    end = index + match.length;
  }
  return [...parts, text.slice(end)];
}

const SNIPPET_LEAD = 40;

/** Erste Textstelle mit einem Treffer, der im Titel fehlt. Erklärt, warum der Drill in der Liste steht. */
export function findSnippet(title: string, texts: (string | null | undefined)[], terms: string[]): string | undefined {
  if (splitHighlight(title, terms).length > 1) return undefined;
  for (const text of texts) {
    if (!text) continue;
    const [before, ...rest] = splitHighlight(text, terms);
    if (rest.length === 0) continue;
    if (before.length <= SNIPPET_LEAD) return text;
    // Weit hinten im Text: kurz davor an einer Wortgrenze einsteigen
    const start = before.indexOf(" ", before.length - SNIPPET_LEAD) + 1 || before.length;
    return `… ${text.slice(start)}`;
  }
  return undefined;
}
