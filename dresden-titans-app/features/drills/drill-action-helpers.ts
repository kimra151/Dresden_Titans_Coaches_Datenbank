import { authErrorMessage } from "@/features/auth/auth";

import type { Prisma } from "@prisma/client";

import type { DrillErrorCode, DrillFailure } from "@/features/drills/types";

// Reine Helfer der Drill-Actions. Ohne "use server", damit sie keine Endpunkte werden.

export const CATEGORY_OFF = "Diese Kategorie ist gerade abgeschaltet. Bitte wähle eine andere.";

export function failure(code: DrillErrorCode, error: string): DrillFailure {
  return { success: false, code, error };
}

/** Macht aus einer Exception eine typisierte Antwort; Unerwartetes landet im Server-Log */
export function toFailure(action: string, error: unknown, fallback: string): DrillFailure {
  const authError = authErrorMessage(error);
  if (authError) return failure((error as Error).message as "UNAUTHORIZED" | "MAINTENANCE" | "FORBIDDEN", authError);
  console.error(`[${action}] Fehler:`, error);
  return failure("INTERNAL", fallback);
}

// Actions sind öffentliche Endpunkte, der Typ `string` gilt zur Laufzeit nicht
export function isDrillId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 64;
}

export const DRILL_DETAIL_SELECT = {
  id: true, title: true, category: true, level: true, subcategories: true,
  duration: true, players: true, objective: true, description: true, posterImage: true,
  videoUrl: true, keyPoints: true, constraints: true, execution: true, views: true,
  mistakes: { select: { error: true, fix: true }, orderBy: { order: "asc" } },
  tags: { select: { tag: { select: { name: true } } }, orderBy: { tag: { name: "asc" } } },
  createdAt: true, updatedAt: true,
  author: { select: { id: true, name: true, role: true, avatar: true } },
} satisfies Prisma.DrillSelect;

/** Datumswerte als Text, Tags als einfache Liste */
export function serializeDrill<T extends Prisma.DrillGetPayload<{ select: typeof DRILL_DETAIL_SELECT }>>(drill: T) {
  return {
    ...drill,
    tags: drill.tags.map(({ tag }) => tag.name),
    createdAt: drill.createdAt.toISOString(),
    updatedAt: drill.updatedAt.toISOString(),
  };
}
