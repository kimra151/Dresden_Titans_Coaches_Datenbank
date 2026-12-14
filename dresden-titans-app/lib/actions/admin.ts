"use server";

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { requireUser } from "@/lib/auth";
import { parseNotifications, type NotificationKey } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import {
  CONTENT_PER_PAGE,
  contentUrlSchema,
  drillEditSchema,
  drillIdsSchema,
  statusChangeSchema,
  type ContentSort,
  type StatusChangeInput,
} from "@/lib/admin-content";
import { sendMails } from "@/lib/mail";
import {
  fillTemplate,
  REVIEW_COLUMNS,
  reviewNoteSchema,
  reviewSchema,
  type ReviewColumn,
  type ReviewInput,
} from "@/lib/review";
import type { DrillStatus, Prisma } from "@prisma/client";
import type { z } from "zod";

// ═══════════════════════════════════════════════════════════
// INHALTE VERWALTEN (/admin/content)
// ═══════════════════════════════════════════════════════════

/** Eine Seite der Tabelle. Nimmt die Adresszeile ungeprüft entgegen. */
export async function getAdminDrills(rawQuery: Record<string, string | string[] | undefined>) {
  try {
    await requireUser("CAN_ADMIN");
    const { search, status, category, level, trash, sort, order, ...query } = contentUrlSchema.parse(rawQuery);

    // % und _ sind in LIKE Platzhalter und müssen wörtlich gesucht werden
    const text = { contains: search.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } as const;
    const where = {
      deletedAt: trash ? { not: null } : null,
      status,
      category,
      level,
      ...(search ? { OR: [{ title: text }, { author: { name: text } }] } : {}),
    } satisfies Prisma.DrillWhereInput;

    const [total, trashCount] = await Promise.all([
      prisma.drill.count({ where }),
      prisma.drill.count({ where: { deletedAt: { not: null } } }),
    ]);
    // Nach dem Löschen der letzten Zeilen kann es diese Seite nicht mehr geben
    const totalPages = Math.max(1, Math.ceil(total / CONTENT_PER_PAGE));
    const page = Math.min(query.page, totalPages);

    const orderBy: Record<ContentSort, Prisma.DrillOrderByWithRelationInput> = {
      title: { title: order },
      author: { author: { name: order } },
      category: { category: order },
      status: { status: order },
      views: { views: order },
      date: trash ? { deletedAt: order } : { createdAt: order },
    };
    const drills = await prisma.drill.findMany({
      where,
      orderBy: [orderBy[sort], { id: "asc" }], // die ID hält die Reihenfolge beim Blättern stabil
      skip: (page - 1) * CONTENT_PER_PAGE,
      take: CONTENT_PER_PAGE,
      select: {
        id: true, title: true, category: true, level: true, status: true, views: true,
        createdAt: true, deletedAt: true, author: { select: { name: true } },
      },
    });

    return { success: true as const, drills, total, trashCount, page, totalPages };
  } catch (error) {
    return { success: false as const, error: reviewError("getAdminDrills", error, "Drills konnten nicht geladen werden.") };
  }
}

/** count: so viele Drills hat die Aktion wirklich geändert */
type ContentResult = { success: true; count: number } | { success: false; error: string };

const NOTHING_CHANGED = "Nichts geändert. Die Drills wurden inzwischen geändert oder verschoben.";

function contentChanged(count: number): ContentResult {
  if (count === 0) return { success: false, error: NOTHING_CHANGED };
  updateTag("drills"); // Bibliothek zeigt die Änderung sofort
  revalidatePath("/admin/content");
  return { success: true, count };
}

export async function updateDrillBasics(input: z.input<typeof drillEditSchema>): Promise<ContentResult> {
  try {
    await requireUser("CAN_ADMIN");
    const validation = drillEditSchema.safeParse(input);
    if (!validation.success) return { success: false, error: validation.error.issues[0].message };
    const { id, ...data } = validation.data;

    const { count } = await prisma.drill.updateMany({ where: { id, deletedAt: null }, data });
    return contentChanged(count);
  } catch (error) {
    return { success: false, error: reviewError("updateDrillBasics", error, "Änderung konnte nicht gespeichert werden.") };
  }
}

/**
 * Setzt den Status und hält im Verlauf fest, wer das war. Danach gehen die Mails raus.
 * Jeder Statuswechsel durch Admins läuft hier durch.
 */
async function changeStatus(adminId: string, where: Prisma.DrillWhereInput, status: DrillStatus, comment: string) {
  const ids = await prisma.$transaction(async (tx) => {
    const changed = await tx.drill.updateManyAndReturn({
      where: { ...where, deletedAt: null },
      // Eine alte Begründung verschwindet mit der Freigabe
      data: { status, ...(comment || status === "APPROVED" ? { adminComment: comment || null } : {}) },
      select: { id: true },
    });
    await tx.drillReview.createMany({
      data: changed.map(({ id }) => ({ drillId: id, authorId: adminId, status, comment: comment || null })),
    });
    return changed.map(({ id }) => id);
  });

  if (ids.length > 0) {
    after(() => notifyAuthors(ids, status, comment));
    updateTag("drills"); // Bibliothek zeigt die Änderung sofort
  }
  return ids.length;
}

export async function batchUpdateDrillStatus(input: StatusChangeInput): Promise<ContentResult> {
  try {
    const admin = await requireUser("CAN_ADMIN");
    const validation = statusChangeSchema.safeParse(input);
    if (!validation.success) return { success: false, error: validation.error.issues[0].message };
    const { ids, status, comment } = validation.data;

    // Wer den Status schon hat, bekommt keine zweite Nachricht, außer mit neuem Kommentar
    const where = { id: { in: ids }, ...(comment ? {} : { status: { not: status } }) };
    return contentChanged(await changeStatus(admin.id, where, status, comment));
  } catch (error) {
    return { success: false, error: reviewError("batchUpdateDrillStatus", error, "Status konnte nicht geändert werden.") };
  }
}

/** In den Papierkorb oder zurück. Der Status bleibt dabei, wie er war. */
async function setTrashed(action: string, ids: string[], trashed: boolean): Promise<ContentResult> {
  try {
    await requireUser("CAN_ADMIN");
    const { count } = await prisma.drill.updateMany({
      where: { id: { in: drillIdsSchema.parse(ids) }, deletedAt: trashed ? null : { not: null } },
      data: { deletedAt: trashed ? new Date() : null },
    });
    return contentChanged(count);
  } catch (error) {
    const fallback = trashed ? "Löschen fehlgeschlagen." : "Wiederherstellen fehlgeschlagen.";
    return { success: false, error: reviewError(action, error, fallback) };
  }
}

export async function softDeleteDrills(ids: string[]): Promise<ContentResult> {
  return setTrashed("softDeleteDrills", ids, true);
}

export async function restoreDrills(ids: string[]): Promise<ContentResult> {
  return setTrashed("restoreDrills", ids, false);
}

// ═══════════════════════════════════════════════════════════
// REVIEW
// ═══════════════════════════════════════════════════════════

/** So viele Karten zeigt eine Spalte, alle weiteren stehen in /admin/content */
const CARDS_PER_COLUMN = 30;

function reviewError(action: string, error: unknown, fallback: string): string {
  if (error instanceof Error && error.message === "UNAUTHORIZED") return "Nicht authentifiziert.";
  if (error instanceof Error && error.message === "FORBIDDEN") return "Dafür fehlt dir die Berechtigung.";
  console.error(`[${action}] Fehler:`, error);
  return fallback;
}

async function loadColumn(column: ReviewColumn) {
  const where = {
    deletedAt: null,
    status: { in: REVIEW_COLUMNS[column].statuses },
  } satisfies Prisma.DrillWhereInput;
  const [total, drills] = await Promise.all([
    prisma.drill.count({ where }),
    prisma.drill.findMany({
      where,
      // Offene: wer am längsten wartet, zuerst. Sonst: zuletzt bearbeitete zuerst.
      orderBy: [column === "decided" ? { updatedAt: "desc" } : { createdAt: "asc" }, { id: "asc" }],
      take: CARDS_PER_COLUMN,
      select: {
        id: true, title: true, category: true, level: true, status: true, createdAt: true, adminComment: true,
        author: { select: { name: true, avatar: true } },
        // Wer hat den Drill zuletzt übernommen?
        reviews: {
          where: { status: "IN_REVIEW" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { author: { select: { name: true } } },
        },
      },
    }),
  ]);
  return {
    total,
    drills: drills.map(({ reviews, ...drill }) => ({ ...drill, reviewer: reviews[0]?.author?.name ?? null })),
  };
}

export async function getReviewBoard() {
  try {
    await requireUser("CAN_ADMIN");
    const [pending, inReview, decided] = await Promise.all([
      loadColumn("pending"),
      loadColumn("inReview"),
      loadColumn("decided"),
    ]);
    return { success: true as const, board: { pending, inReview, decided } };
  } catch (error) {
    return { success: false as const, error: reviewError("getReviewBoard", error, "Drills konnten nicht geladen werden.") };
  }
}

/** Was nur Admins sehen: Verlauf mit Notizen, neueste zuerst. Der Drill selbst kommt aus getDrillById. */
export async function getReviewHistory(drillId: string) {
  try {
    await requireUser("CAN_ADMIN");
    const history = await prisma.drillReview.findMany({
      where: { drillId: String(drillId) },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, status: true, comment: true, createdAt: true, author: { select: { name: true } } },
    });
    return { success: true as const, history };
  } catch (error) {
    return { success: false as const, error: reviewError("getReviewHistory", error, "Verlauf konnte nicht geladen werden.") };
  }
}

// Der neue Status ist da schon gespeichert: Ist Clerk nicht erreichbar, entfällt nur die Mail
async function wantsNotification(clerkId: string, key: NotificationKey): Promise<boolean> {
  try {
    const client = await clerkClient();
    const { privateMetadata } = await client.users.getUser(clerkId);
    return parseNotifications(privateMetadata.notifications)[key];
  } catch (error) {
    console.error("[wantsNotification] Fehler:", error);
    return false;
  }
}

const REVIEW_MAILS = {
  APPROVED: { setting: "drillApproved", template: "emailTemplateApproved", subject: "Freigegeben" },
  REVISION_REQUESTED: { setting: "drillFeedback", template: "emailTemplateRevision", subject: "Bitte überarbeiten" },
  REJECTED: { setting: "drillFeedback", template: "emailTemplateRejected", subject: "Abgelehnt" },
} as const;

/** Läuft nach der Antwort: Scheitert der Versand, steht es nur im Server-Log */
async function notifyAuthors(drillIds: string[], status: DrillStatus, comment: string) {
  if (!(status in REVIEW_MAILS)) return;
  const { setting, template, subject } = REVIEW_MAILS[status as keyof typeof REVIEW_MAILS];
  try {
    const [settings, drills] = await Promise.all([
      prisma.systemSetting.upsert({ where: { id: "singleton" }, create: {}, update: {} }),
      prisma.drill.findMany({
        where: { id: { in: drillIds }, author: { email: { not: null }, status: "ACTIVE" } },
        select: { id: true, title: true, author: { select: { name: true, email: true, clerkId: true } } },
      }),
    ]);
    const clerkIds = [...new Set(drills.map(({ author }) => author.clerkId))];
    const wanted = new Map(
      await Promise.all(clerkIds.map(async (id) => [id, await wantsNotification(id, setting)] as const)),
    );

    const baseUrl = process.env.NEXT_PUBLIC_URL;
    await sendMails(
      drills
        .filter(({ author }) => wanted.get(author.clerkId))
        .map(({ id, title, author }) => {
          // Überarbeitet wird im Profil
          const link = baseUrl ? new URL(status === "APPROVED" ? `/drills/${id}` : "/profile", baseUrl).href : "";
          const text = fillTemplate(settings[template], { name: author.name, title, comment, link });
          return {
            to: author.email!,
            subject: `${subject}: ${title}`,
            text: link && !text.includes(link) ? `${text}\n\n${link}` : text,
          };
        }),
    );
  } catch (error) {
    console.error("[notifyAuthors] Fehler:", error);
  }
}

type ReviewResult = { success: true } | { success: false; error: string };

/** Übernehmen, zurücklegen oder entscheiden */
export async function reviewDrill(input: ReviewInput): Promise<ReviewResult> {
  try {
    const admin = await requireUser("CAN_ADMIN");
    const validation = reviewSchema.safeParse(input);
    if (!validation.success) return { success: false, error: validation.error.issues[0].message };
    const { drillId, seenStatus, status, comment } = validation.data;

    // seenStatus im where: Klicken zwei Admins gleichzeitig, gewinnt der erste
    const count = await changeStatus(admin.id, { id: drillId, status: seenStatus }, status, comment);
    revalidatePath("/admin/reviews", "layout"); // Board und Prüfseite, auch nach einem Konflikt
    return count > 0
      ? { success: true }
      : { success: false, error: "Der Drill wurde inzwischen geändert oder gelöscht. Hier siehst du den neuen Stand." };
  } catch (error) {
    return { success: false, error: reviewError("reviewDrill", error, "Das konnte nicht gespeichert werden.") };
  }
}

export async function addReviewNote(input: z.input<typeof reviewNoteSchema>): Promise<ReviewResult> {
  try {
    const admin = await requireUser("CAN_ADMIN");
    const validation = reviewNoteSchema.safeParse(input);
    if (!validation.success) return { success: false, error: validation.error.issues[0].message };
    const { drillId, text } = validation.data;

    await prisma.drillReview.create({ data: { drillId, authorId: admin.id, comment: text } });
    revalidatePath(`/admin/reviews/${drillId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: reviewError("addReviewNote", error, "Notiz konnte nicht gespeichert werden.") };
  }
}
