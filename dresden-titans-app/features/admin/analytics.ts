import { z } from "zod";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/features/drills/labels";
import type { Category, Level } from "@prisma/client";

export const ANALYTICS_RANGES = ["30", "90", "365"] as const;

/** Adresszeile von /admin/analytics. Unbekannte Werte fallen auf 30 Tage zurück. */
export const analyticsUrlSchema = z.object({ days: z.enum(ANALYTICS_RANGES).catch("30") });

export type DrillStats = {
  id: string;
  title: string;
  category: Category;
  level: Level;
  authorId: string;
  authorName: string;
  createdAt: Date;
  isNew: boolean;
  views: number;
  /** Aufrufe ohne die des Autors selbst */
  viewsByOthers: number;
};

export type Summary = ReturnType<typeof summarize>;

const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title, "de");

/** Aufbereitung für Seite und PDF. Die Eingabe bleibt unverändert, gruppiert wird nach authorId. */
export function summarize(drills: DrillStats[]) {
  const authors = new Map<string, { id: string; name: string; drills: number; views: number }>();
  for (const { authorId, authorName, viewsByOthers } of drills) {
    const author = authors.get(authorId) ?? { id: authorId, name: authorName, drills: 0, views: 0 };
    author.drills += 1;
    author.views += viewsByOthers;
    authors.set(authorId, author);
  }

  return {
    totalViews: drills.reduce((sum, drill) => sum + drill.views, 0),
    newDrills: drills.filter((drill) => drill.isNew).length,
    unseenDrills: drills.filter((drill) => drill.views === 0).length,
    topDrills: drills
      .filter((drill) => drill.views > 0)
      .sort((a, b) => b.views - a.views || byTitle(a, b))
      .slice(0, 10),
    authors: [...authors.values()].sort((a, b) => b.views - a.views || b.drills - a.drills || a.name.localeCompare(b.name, "de")),
    // Auch leere Kategorien: Sie zeigen, wo der Bibliothek noch Drills fehlen
    categories: (Object.keys(CATEGORY_LABELS) as Category[])
      .map((key) => {
        const own = drills.filter((drill) => drill.category === key);
        return { key, label: CATEGORY_LABELS[key], drills: own.length, views: own.reduce((sum, drill) => sum + drill.views, 0) };
      })
      .sort((a, b) => b.drills - a.drills),
  };
}

/** CSV für deutsches Excel: BOM, Semikolon, Text immer in Anführungszeichen, Schutz vor Formeln */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    if (typeof value === "number") return String(value);
    const safe = /^\s*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  return "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
}

const dresdenDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }); // JJJJ-MM-TT

export function drillsCsv(drills: DrillStats[]): string {
  const rows = [...drills]
    .sort((a, b) => b.views - a.views || byTitle(a, b))
    .map((d) => [d.title, CATEGORY_LABELS[d.category], LEVEL_LABELS[d.level], d.authorName, d.views, d.viewsByOthers, dresdenDay.format(d.createdAt)]);
  return toCsv([["Titel", "Kategorie", "Level", "Coach", "Aufrufe", "Davon von anderen", "Eingereicht am"], ...rows]);
}
