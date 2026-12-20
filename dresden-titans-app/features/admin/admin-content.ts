import { z } from "zod";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle
import { needsComment, REVIEW_TEXT_MAX } from "@/features/admin/review";
import { CATEGORIES, createDrillSchema, LEVELS } from "@/features/drills/validation";

// Regeln der Seite /admin/content, gemeinsam für Oberfläche und Server

/** In der Reihenfolge des Ablaufs. Der Test prüft, dass keiner fehlt. */
export const DRILL_STATUSES = [
  "DRAFT",
  "PENDING",
  "IN_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "REJECTED",
] as const satisfies DrillStatus[];

/** "date" ist das Datum der Einreichung, im Papierkorb das der Löschung */
export const CONTENT_SORTS = ["title", "author", "category", "status", "views", "date"] as const;
export type ContentSort = (typeof CONTENT_SORTS)[number];
type SortOrder = "asc" | "desc";

/** Texte beginnen bei A, Zahlen und Daten beim größten Wert */
const defaultOrder = (sort: ContentSort): SortOrder => (sort === "views" || sort === "date" ? "desc" : "asc");

/** Adresszeile von /admin/content. Unbekannte Werte fallen weg. */
export const contentUrlSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).catch(1),
    search: z.string().transform((text) => text.slice(0, 100).trim()).catch(""),
    status: z.enum(DRILL_STATUSES).optional().catch(undefined),
    category: z.enum(CATEGORIES).optional().catch(undefined),
    level: z.enum(LEVELS).optional().catch(undefined),
    trash: z.literal("1").transform(() => true).catch(false),
    sort: z.enum(CONTENT_SORTS).catch("date"),
    order: z.enum(["asc", "desc"]).optional().catch(undefined),
  })
  .transform(({ order, ...rest }) => ({ ...rest, order: order ?? defaultOrder(rest.sort) }));

export type ContentFilters = z.output<typeof contentUrlSchema>;

/** Gegenstück zu contentUrlSchema. Standardwerte fehlen, damit Links kurz bleiben. */
export function contentHref(filters: ContentFilters): string {
  const params = new URLSearchParams();
  if (filters.trash) params.set("trash", "1");
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  if (filters.level) params.set("level", filters.level);
  if (filters.sort !== "date") params.set("sort", filters.sort);
  if (filters.order !== defaultOrder(filters.sort)) params.set("order", filters.order);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.size ? `/admin/content?${params}` : "/admin/content";
}

/** Klick auf eine Spalte: erst ihre übliche Richtung, beim zweiten Mal umgekehrt */
export function sortHref(filters: ContentFilters, sort: ContentSort): string {
  const order = filters.sort !== sort ? defaultOrder(sort) : filters.order === "asc" ? "desc" : "asc";
  return contentHref({ ...filters, sort, order, page: 1 });
}

export const CONTENT_PER_PAGE = 25;

const drillId = z.string().min(1).max(64);
/** Mehr als eine Seite lässt sich nicht auswählen */
export const drillIdsSchema = z.array(drillId).min(1).max(CONTENT_PER_PAGE);

export const statusChangeSchema = z
  .object({
    ids: drillIdsSchema,
    status: z.enum(DRILL_STATUSES),
    comment: z.string().trim().max(REVIEW_TEXT_MAX, `Maximal ${REVIEW_TEXT_MAX} Zeichen`).default(""),
  })
  .refine(({ status, comment }) => !needsComment(status) || comment.length > 0, {
    path: ["comment"],
    error: "Bitte schreib dazu, was der Coach ändern soll.",
  });

export type StatusChangeInput = z.input<typeof statusChangeSchema>;

export const drillEditSchema = createDrillSchema
  .pick({ title: true, category: true, level: true })
  .extend({ id: drillId });
