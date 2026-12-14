import type { Category, DrillStatus, Level } from "@prisma/client";

// ═══════════════════════════════════════════════════════════
// CLIENT-TYPEN
// Prisma Date-Objekte werden zu Strings serialisiert!
// ═══════════════════════════════════════════════════════════

export interface DrillAuthor {
  id: string;
  name: string;
  role: string;
  avatar: string | null;
}

export interface Drill {
  id: string;
  title: string;
  category: Category;
  level: Level;
  duration: number; // Minuten
  players: string;
  objective: string;
  description: string | null;
  videoUrl: string;
  posterImage: string | null;
  execution: string[];
  keyPoints: string[];
  mistakes: { error: string; fix: string | null }[];
  constraints: string | null;
  subcategories: string[];
  tags: string[];
  views: number;
  author: DrillAuthor;
  createdAt: string; // ISO-String
  updatedAt: string; // ISO-String
}

export interface DrillListItem {
  id: string;
  title: string;
  category: Category;
  level: Level;
  duration: number; // Minuten
  videoUrl: string;
  posterImage: string | null;
  
  // Wiederverwendung des bestehenden Typs für Konsistenz
  author: Pick<DrillAuthor, 'name' | 'avatar'>;
  
  createdAt: string;
  objective?: string | null;

  /** Bei einer Suche: Textstelle mit dem Treffer, wenn er nicht schon im Titel steht */
  snippet?: string;
}

export interface PaginatedDrills {
  drills: DrillListItem[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
  /** Bei einer Suche: Begriffe, die in den Treffern markiert werden */
  terms?: string[];
}

// ═══════════════════════════════════════════════════════════
// RÜCKGABEN DER SERVER ACTIONS
// `success` unterscheidet die Fälle: Nach der Prüfung kennt
// TypeScript entweder die Daten oder `code` und `error`.
// ═══════════════════════════════════════════════════════════

/** Meldung, wenn der Wartungsmodus einen Coach aussperrt */
export const MAINTENANCE_MESSAGE = "Die App ist gerade in Wartung. Bitte versuche es später noch einmal.";

export type DrillErrorCode =
  | "UNAUTHORIZED"
  | "MAINTENANCE"
  | "FORBIDDEN"
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "INTERNAL";

export interface DrillFailure {
  success: false;
  code: DrillErrorCode;
  error: string; // Meldung für die Oberfläche
}

export type GetDrillsResult = { success: true; data: PaginatedDrills } | DrillFailure;

/** Treffer je Kategorie; Kategorien ohne Treffer fehlen. */
export type CategoryCounts = Partial<Record<Category, number>>;
export type GetCategoryCountsResult = { success: true; counts: CategoryCounts } | DrillFailure;

export type GetDrillResult =
  | { success: true; drill: Drill; status: DrillStatus; adminComment: string | null; isFavorite: boolean }
  | DrillFailure;

export type SetFavoriteResult = { success: true } | DrillFailure;

/** counted: false, wenn der Aufruf schon gezählt war oder der Drill nicht öffentlich ist */
export type IncrementDrillViewResult = { success: true; counted: boolean } | DrillFailure;
