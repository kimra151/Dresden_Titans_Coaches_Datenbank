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

// ═══════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════

export const createDrillSchema = z.object({
  title: z
    .string()
    .min(3, "Titel muss mindestens 3 Zeichen haben")
    .max(120, "Titel darf maximal 120 Zeichen haben"),
  
  category: z.enum(CATEGORIES, {
    error: "Bitte wähle eine Kategorie aus",
  }),
  
  level: z.enum(LEVELS, {
    error: "Bitte wähle ein Level aus",
  }),

  // NEU: Subcategory beim Erstellen (optional, da nicht jeder Drill eine Spielform ist)
  subcategories: z.array(z.enum(SUBCATEGORIES)).optional(),

  objective: z
    .string()
    .min(10, "Beschreibung muss mindestens 10 Zeichen haben")
    .max(2000, "Beschreibung ist zu lang (max. 2000 Zeichen)"),
  
  videoUrl: z.string().url("Bitte gib eine gültige Video-URL ein"),
  
  posterImage: z.string().url("Ungültige Bild-URL").optional().nullable(),

  keyPoints: z
    .array(z.string().min(1, "Coaching Point darf nicht leer sein").max(200))
    .min(1, "Mindestens ein Coaching Point ist erforderlich")
    .max(10, "Maximal 10 Coaching Points erlaubt"),
    
  constraints: z.string().max(1000, "Constraints sind zu lang").optional().nullable(),
  duration: z.string().max(50).optional().default("10 Min"),
  players: z.string().max(100).optional().default("Ab 2 Spielern"),
});

export type CreateDrillInput = z.infer<typeof createDrillSchema>;

// Für Pagination & Filtering
export const getDrillsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(12),
  category: z.enum(CATEGORIES).optional(),
  level: z.enum(LEVELS).optional(),
  search: z.string().max(100, "Suchbegriff zu lang").optional(),
  // NEU: Array von Strings für Multi-Select Filter
  subcategories: z.array(z.string()).optional(),
});

export type GetDrillsInput = z.infer<typeof getDrillsSchema>;