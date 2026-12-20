import { z } from "zod";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle

/**
 * Spalten des Boards auf /admin/reviews. Zusammen decken sie jeden Status außer DRAFT ab,
 * damit kein eingereichter Drill aus der Übersicht fällt.
 */
export const REVIEW_COLUMNS = {
  pending: { label: "Warteschlange", statuses: ["PENDING"] },
  inReview: { label: "In Prüfung", statuses: ["IN_REVIEW"] },
  decided: { label: "Entschieden", statuses: ["APPROVED", "REVISION_REQUESTED", "REJECTED"] },
} satisfies Record<string, { label: string; statuses: DrillStatus[] }>;

export type ReviewColumn = keyof typeof REVIEW_COLUMNS;
export const REVIEW_COLUMN_KEYS = Object.keys(REVIEW_COLUMNS) as ReviewColumn[];

/** Spalte, in der ein Drill steht. Entwürfe sind nicht eingereicht und haben keine. */
export function reviewColumnOf(status: DrillStatus): ReviewColumn | undefined {
  return REVIEW_COLUMN_KEYS.find((key) => (REVIEW_COLUMNS[key].statuses as DrillStatus[]).includes(status));
}

/** Wartet noch auf eine Entscheidung */
export const isOpenReview = (status: DrillStatus) => status === "PENDING" || status === "IN_REVIEW";

/** Bei diesen Status muss der Coach erfahren, was fehlt */
export const needsComment = (status: DrillStatus) => status === "REJECTED" || status === "REVISION_REQUESTED";

export const REVIEW_TEXT_MAX = 2000;
const reviewText = z.string().trim().max(REVIEW_TEXT_MAX, `Maximal ${REVIEW_TEXT_MAX} Zeichen`);
const drillId = z.string().min(1).max(64);
const reviewStatus = z.enum(["PENDING", "IN_REVIEW", "APPROVED", "REVISION_REQUESTED", "REJECTED"]);
export type ReviewStatus = z.output<typeof reviewStatus>;

export const reviewSchema = z
  .object({
    drillId,
    /** Status, den der Admin beim Klicken vor sich hatte */
    seenStatus: reviewStatus,
    status: reviewStatus,
    comment: reviewText.default(""),
  })
  .refine(({ status, comment }) => !needsComment(status) || comment.length > 0, {
    path: ["comment"],
    error: "Bitte schreib dazu, was fehlt oder warum du den Drill ablehnst.",
  })
  .refine(({ status, seenStatus }) => status !== seenStatus, { error: "Der Drill hat diesen Status schon." })
  .refine(({ status, seenStatus }) => !isOpenReview(status) || isOpenReview(seenStatus), {
    error: "Über diesen Drill ist schon entschieden.",
  });

export type ReviewInput = z.input<typeof reviewSchema>;

export const reviewNoteSchema = z.object({ drillId, text: reviewText.min(1, "Bitte schreib erst eine Notiz.") });

/** Setzt {{name}}, {{title}} usw. ein. Unbekannte Platzhalter bleiben stehen. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, key) => values[key] ?? placeholder);
}

/**
 * Mail nach einer Entscheidung. Fehlen Rückmeldung oder Link in der Vorlage, stehen sie am Ende:
 * Was der Admin dem Coach schreibt, darf nicht verloren gehen.
 */
export function decisionMailText(
  template: string,
  values: { name: string; title: string; comment: string; link: string },
): string {
  const { comment, link } = values;
  const parts = [fillTemplate(template, values)];
  if (comment && !/\{\{\s*comment\s*\}\}/.test(template)) parts.push(`Rückmeldung: ${comment}`);
  if (link && !parts[0].includes(link)) parts.push(link);
  return parts.join("\n\n");
}
