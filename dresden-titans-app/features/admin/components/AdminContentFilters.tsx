"use client";

import { contentHref, contentUrlSchema, DRILL_STATUSES, type ContentFilters } from "@/features/admin/admin-content";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/features/drills/labels";
import { STATUS_BADGE } from "@/features/drills/components/DrillStatusBadge";
import { AdminFilters } from "./AdminFilters";

const SELECTS = [
  {
    name: "status",
    allLabel: "Alle Status",
    options: DRILL_STATUSES.map((status) => [status, STATUS_BADGE[status].label] as const),
  },
  { name: "category", allLabel: "Alle Kategorien", options: Object.entries(CATEGORY_LABELS) },
  // "ALL" ist hier ein echter Wert: Drills, die für jedes Level gedacht sind
  { name: "level", allLabel: "Jedes Level", options: Object.entries(LEVEL_LABELS) },
] as const;

export function AdminContentFilters({ active, total }: { active: ContentFilters; total: number }) {
  return (
    <AdminFilters
      label="Inhalte filtern"
      searchLabel="Nach Titel oder Coach suchen"
      placeholder="Titel oder Coach…"
      active={active}
      count={total === 1 ? "1 Drill" : `${total} Drills`}
      selects={SELECTS}
      parse={contentUrlSchema.parse}
      toHref={contentHref}
    />
  );
}
