import { z } from "zod";

// Eingaben für Playlists und Trainingspläne. Server Actions sind öffentliche
// Endpunkte, ihre TypeScript-Typen gelten zur Laufzeit nicht.

/** Ohne diese Prüfung ließe sich statt einer ID ein Prisma-Filter wie { not: "" } schicken */
export const idSchema = z.string().min(1).max(64);

export const visibilitySchema = z.enum(["PRIVATE", "TEAM", "PUBLIC"], { error: "Ungültige Sichtbarkeit." });

export const createPlaylistSchema = z.object({
  title: z.string().trim().min(1, "Bitte gib einen Titel ein.").max(100, "Der Titel ist zu lang (max. 100 Zeichen)."),
  visibility: visibilitySchema,
  description: z
    .string()
    .trim()
    .max(500, "Die Beschreibung ist zu lang (max. 500 Zeichen).")
    .transform((text) => text || null)
    .optional(),
});

/** Ohne Sichtbarkeit, die hat eine eigene Action mit Team-Prüfung */
export const updatePlaylistSchema = createPlaylistSchema.omit({ visibility: true }).partial();

export const drillOrderSchema = z.array(idSchema).max(1000);

/** Leeres Feld wird gelöscht (null), ein fehlendes bleibt beim Speichern unverändert */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Ein Feld ist zu lang (max. ${max} Zeichen).`)
    .nullable()
    .transform((text) => text || null)
    .optional();

const ITEM_DURATION_ERROR = "Bitte gib für jede Übung eine Dauer von 1 bis 240 Minuten an.";

const planItemSchema = z.object({
  drillId: idSchema.nullish(),
  customTitle: optionalText(120),
  // Platz für den Ablauf eines ganzen Drills (20 Schritte zu je 500 Zeichen)
  customSetup: optionalText(12_000),
  customCues: optionalText(12_000),
  duration: z
    .number({ error: ITEM_DURATION_ERROR })
    .int(ITEM_DURATION_ERROR)
    .min(1, ITEM_DURATION_ERROR)
    .max(240, ITEM_DURATION_ERROR),
});

export const createPracticePlanSchema = z.object({
  title: z.string().trim().min(1, "Bitte gib einen Titel ein.").max(120, "Der Titel ist zu lang (max. 120 Zeichen)."),
  team: optionalText(60),
  // Wert von <input type="date">, leer heißt: kein Datum
  date: z
    .union([z.literal(""), z.iso.date()], { error: "Ungültiges Datum." })
    .transform((date) => (date ? new Date(date) : null))
    .optional(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Bitte gib eine Startzeit an (z. B. 18:00).").optional(),
  playerCount: optionalText(60),
  courtCount: optionalText(60),
  duration: optionalText(60),
  theme: optionalText(200),
  notes: optionalText(5000),
});

/** Tag der Kopie, leer heißt: noch ohne Datum */
export const planDateSchema = createPracticePlanSchema.shape.date;

export const MAX_PLAN_ITEMS = 100;

/** Drills, die der Editor auf einmal in einen Plan übernimmt */
export const planDrillIdsSchema = z.array(idSchema).max(MAX_PLAN_ITEMS, `Maximal ${MAX_PLAN_ITEMS} Übungen pro Plan.`);

export const updatePracticePlanSchema = createPracticePlanSchema.partial().extend({
  // Die Reihenfolge der Liste ist die Reihenfolge im Plan
  items: z.array(planItemSchema).max(MAX_PLAN_ITEMS, `Maximal ${MAX_PLAN_ITEMS} Übungen pro Plan.`).optional(),
});

export type UpdatePlaylistInput = z.input<typeof updatePlaylistSchema>;
export type CreatePracticePlanInput = z.input<typeof createPracticePlanSchema>;
export type UpdatePracticePlanInput = z.input<typeof updatePracticePlanSchema>;
