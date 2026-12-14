import { z } from "zod";

// ═══════════════════════════════════════════════════════════
// KONSTANTEN
// ═══════════════════════════════════════════════════════════
export const CATEGORIES = [
  "SHOOTING",
  "FINISHING",
  "BALLHANDLING",
  "DEFENSE",
  "ATHLETICS",
  "TEAM_OFFENSE",
  "TEAM_DEFENSE",
] as const;

export const LEVELS = [
  "U10_U12",
  "U13_U14",
  "JBBL",
  "NBBL",
  "PRO",
  "ALL",
] as const;

// NEU: Erlaubte Spielformen (Subcategories)
export const SUBCATEGORIES = [
  "1V1",
  "1V2",
  "2V2",
  "2V3",
  "3V3",
  "4V4",
  "5V5",
  "INDIVIDUAL",
] as const;
export type Subcategory = (typeof SUBCATEGORIES)[number];

// ═══════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════

/** Obergrenzen für Schema und Eingabefelder */
export const DRILL_LIMITS = {
  title: 120,
  players: 100,
  objective: 2000,
  constraints: 1000,
  duration: 240, // Minuten
  steps: 20,
  stepLength: 500,
  keyPoints: 10,
  keyPointLength: 200,
  mistakes: 10,
  mistakeLength: 500,
} as const;

const DURATION_ERROR = `Bitte gib die Dauer in ganzen Minuten an (1 bis ${DRILL_LIMITS.duration})`;

export const createDrillSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Titel muss mindestens 3 Zeichen haben")
    .max(DRILL_LIMITS.title, `Titel darf maximal ${DRILL_LIMITS.title} Zeichen haben`),

  category: z.enum(CATEGORIES, { error: "Bitte wähle eine Kategorie aus" }),
  level: z.enum(LEVELS, { error: "Bitte wähle ein Level aus" }),

  // Darf leer sein, nicht jeder Drill ist eine Spielform
  subcategories: z.array(z.enum(SUBCATEGORIES)).max(SUBCATEGORIES.length).default([]),

  duration: z
    .number({ error: DURATION_ERROR })
    .int(DURATION_ERROR)
    .min(1, DURATION_ERROR)
    .max(DRILL_LIMITS.duration, DURATION_ERROR),

  players: z
    .string()
    .trim()
    .min(1, "Bitte gib an, wie viele Spieler der Drill braucht")
    .max(DRILL_LIMITS.players, `Maximal ${DRILL_LIMITS.players} Zeichen`),

  objective: z
    .string()
    .trim()
    .min(10, "Das Ziel muss mindestens 10 Zeichen haben")
    .max(DRILL_LIMITS.objective, `Das Ziel ist zu lang (max. ${DRILL_LIMITS.objective} Zeichen)`),

  videoUrl: z.url("Bitte gib eine gültige Video-URL ein"),
  // Fehlt, wenn der Browser aus dem Video kein Bild erzeugen konnte
  posterImage: z.url("Ungültiges Vorschaubild").nullable().default(null),

  // Ablauf, Schritt für Schritt
  execution: z
    .array(z.string().trim().min(1, "Ein Schritt darf nicht leer sein").max(DRILL_LIMITS.stepLength, "Ein Schritt ist zu lang"))
    .max(DRILL_LIMITS.steps, `Maximal ${DRILL_LIMITS.steps} Schritte erlaubt`)
    .default([]),

  keyPoints: z
    .array(z.string().trim().min(1, "Ein Coaching Point darf nicht leer sein").max(DRILL_LIMITS.keyPointLength, "Ein Coaching Point ist zu lang"))
    .min(1, "Mindestens ein Coaching Point ist erforderlich")
    .max(DRILL_LIMITS.keyPoints, `Maximal ${DRILL_LIMITS.keyPoints} Coaching Points erlaubt`),

  mistakes: z
    .array(
      z.object({
        error: z.string().trim().min(1, "Beschreibe zur Korrektur auch den Fehler").max(DRILL_LIMITS.mistakeLength, "Ein Fehler ist zu lang"),
        fix: z.string().trim().max(DRILL_LIMITS.mistakeLength, "Eine Korrektur ist zu lang").nullable(),
      })
    )
    .max(DRILL_LIMITS.mistakes, `Maximal ${DRILL_LIMITS.mistakes} Fehler erlaubt`)
    .default([]),

  constraints: z.string().trim().max(DRILL_LIMITS.constraints, "Einschränkungen sind zu lang").nullable().default(null),
});

export type CreateDrillInput = z.infer<typeof createDrillSchema>;

// Nur Formate, die Browser auch abspielen. MKV und AVI gehören nicht dazu.
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
/** Vorgabe, solange nichts anderes eingestellt ist (System-Einstellungen) */
export const MAX_VIDEO_MB = 50;

/** Prüft Format und Größe, im Formular und noch einmal auf dem Server */
export function videoFileError({ type, size }: { type: string; size: number }, maxMB: number): string | null {
  if (!VIDEO_TYPES.includes(type)) return "Bitte wähle ein Video als MP4, MOV oder WebM.";
  if (!(size > 0)) return "Die Datei ist leer.";
  if (size > maxMB * 1024 * 1024) return `Das Video ist zu groß (max. ${maxMB} MB).`;
  return null;
}

export const POSTER_TYPE = "image/jpeg";
const MAX_POSTER_MB = 2;

/** Das Vorschaubild erzeugt die App selbst, der Server prüft es trotzdem */
export function posterFileError({ type, size }: { type: string; size: number }): string | null {
  const isValid = type === POSTER_TYPE && size > 0 && size <= MAX_POSTER_MB * 1024 * 1024;
  return isValid ? null : "Das Vorschaubild ist ungültig.";
}

export const DRILL_SORTS = ["relevance", "newest", "oldest", "popular", "title"] as const;
export type DrillSort = (typeof DRILL_SORTS)[number];

/** Sortierung, solange niemand eine andere wählt */
export const defaultSort = (search: string): DrillSort => (search ? "relevance" : "newest");

// Für Pagination & Filtering
export const getDrillsSchema = z.object({
  // Obergrenze: OFFSET wird mit der Seitenzahl teurer, und jede Seite ist ein Cache-Eintrag
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  category: z.enum(CATEGORIES).optional(),
  level: z.enum(LEVELS).optional(),
  search: z.string().trim().max(100, "Suchbegriff zu lang").optional(),
  // Mehrfachauswahl: ein Treffer genügt
  subcategories: z.array(z.enum(SUBCATEGORIES)).optional(),
  // "relevance" wirkt nur mit Suchtext, sonst wie "newest"
  sort: z.enum(DRILL_SORTS).default("newest"),
  // Nur die Favoriten des angemeldeten Users
  favorites: z.boolean().optional(),
});

/** Was Aufrufer übergeben (Defaults optional) */
export type GetDrillsInput = z.input<typeof getDrillsSchema>;
/** Geprüft, mit Defaults */
export type DrillQuery = z.output<typeof getDrillsSchema>;

/**
 * Filter aus der Adresszeile von /drills. Unbekannte Werte (alter Link, Tippfehler)
 * fallen weg, statt die ganze Seite mit einem Fehler zu blockieren.
 * Das Gegenstück, das die Adresse baut, ist drillFiltersToQuery in lib/drill-filters.ts.
 */
export const drillUrlSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).catch(1),
    category: z.enum(CATEGORIES).optional().catch(undefined),
    // "ALL" heißt beim Filtern: kein Filter
    level: z.enum(LEVELS).exclude(["ALL"]).optional().catch(undefined),
    search: z.string().transform((text) => text.slice(0, 100).trim()).catch(""),
    subcategory: z
      .string()
      .catch("")
      .transform((list) => SUBCATEGORIES.filter((value) => list.split(",").includes(value))),
    sort: z.enum(DRILL_SORTS).optional().catch(undefined),
    favorites: z.literal("1").transform(() => true).catch(false),
    view: z.enum(["grid", "list"]).catch("grid"),
  })
  .transform(({ subcategory, sort, ...rest }) => ({
    ...rest,
    // Ohne Suchtext gibt es keine Relevanz
    sort: !sort || (sort === "relevance" && !rest.search) ? defaultSort(rest.search) : sort,
    subcategories: subcategory,
  }));

export type DrillFilters = z.output<typeof drillUrlSchema>;
