import type { Category, Level } from "@prisma/client";

// ═══════════════════════════════════════════════════════════
// ENUM → LABEL Mapping (für die UI-Anzeige)
// ═══════════════════════════════════════════════════════════

export const CATEGORY_LABELS: Record<Category, string> = {
  SHOOTING: "Shooting",
  FINISHING: "Finishing",
  BALLHANDLING: "Ballhandling",
  DEFENSE: "Defense",
  ATHLETICS: "Athletik",
  TEAM_OFFENSE: "Team Offense",
  TEAM_DEFENSE: "Team Defense",
};

export const LEVEL_LABELS: Record<Level, string> = {
  U10_U12: "U10 - U12",
  U13_U14: "U13 - U14",
  JBBL: "JBBL (U16)",
  NBBL: "NBBL (U19)",
  PRO: "Pro",
  ALL: "Alle Level",
};

// Alle Kategorien für Filter (inkl. "ALL")
export const ALL_CATEGORIES: Array<{ value: Category | "ALL"; label: string }> = [
  { value: "ALL", label: "Alle Übungen" },
  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
    value: value as Category,
    label,
  })),
];

// Alle Levels für Filter (inkl. "ALL")
export const ALL_LEVELS: Array<{ value: Level | "ALL"; label: string }> = [
  { value: "ALL", label: "Alle Level" },
  ...Object.entries(LEVEL_LABELS).map(([value, label]) => ({
    value: value as Level,
    label,
  })),
];
