/**
 * Neue Reihenfolge einer Playlist. `wanted` enthält nur, was der Coach auf der Seite sah.
 * Alles andere (nicht mehr freigegebene Drills, gerade in einem anderen Tab hinzugefügte)
 * behält seinen Platz, und inzwischen entfernte Drills kommen nicht zurück.
 */
export function mergeOrder(stored: string[], wanted: string[]): string[] {
  const known = [...new Set(wanted)].filter((id) => stored.includes(id));
  const moved = new Set(known);
  let next = 0;
  return stored.map((id) => (moved.has(id) ? known[next++] : id));
}
