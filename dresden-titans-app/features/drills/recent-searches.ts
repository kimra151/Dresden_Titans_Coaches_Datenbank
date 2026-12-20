const KEY = "dt-recent-drill-searches";
const MAX = 5;

/** Neuester Begriff zuerst. Ältere, die nur dessen Anfang sind ("Korb" vor "Korbleger"), fallen weg. */
export function mergeRecentSearch(list: string[], search: string): string[] {
  const term = search.trim();
  if (term.length < 2) return list;
  const key = term.toLowerCase();
  const others = list.filter((entry) => entry.toLowerCase() !== key && !key.startsWith(entry.toLowerCase()));
  return [term, ...others].slice(0, MAX);
}

// Nur in diesem Browser gespeichert. Ist der Speicher gesperrt oder voll, gibt es eben keinen Verlauf.
export function getRecentSearches(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((entry) => typeof entry === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(search: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(mergeRecentSearch(getRecentSearches(), search)));
  } catch {}
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
