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

// ═══════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════

export const createDrillSchema = z.object({
  title: z
    .string()
    .min(3, "Titel muss mindestens 3 Zeichen haben")
    .max(120, "Titel darf maximal 120 Zeichen haben"),
  
  // ✅ KORRIGIERT: invalid_type_error und required_error verwenden
  category: z.enum(CATEGORIES, {
    error: "Bitte wähle eine Kategorie aus",
  }),
  
  level: z.enum(LEVELS, {
    error: "Bitte wähle ein Level aus",
  }),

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
});

export type GetDrillsInput = z.infer<typeof getDrillsSchema>;