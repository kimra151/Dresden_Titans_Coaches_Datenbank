"use server";

import { refresh, revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";

import { actionError, requireUser } from "@/features/auth/auth";
import { parseRole, roleHas } from "@/features/auth/roles";

import { prisma } from "@/shared/lib/prisma";

import { getSystemSettings } from "@/features/admin/system-settings";

import { isOwnUpload } from "@/shared/lib/r2";

import { notifyAdmins } from "@/features/admin/review-mails";

import { createDrillSchema, type CreateDrillInput } from "@/features/drills/validation";
import type { DrillFailure, IncrementDrillViewResult, SetFavoriteResult } from "@/features/drills/types";
import { CATEGORY_OFF, failure, isDrillId, toFailure } from "@/features/drills/drill-action-helpers";

// ═══════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════

export type CreateDrillResult = { success: true; id: string } | DrillFailure;

/** Legt den Drill mit Status PENDING an. Sichtbar wird er erst nach der Freigabe. */
export async function createDrill(rawData: CreateDrillInput): Promise<CreateDrillResult> {
  try {
    const user = await requireUser("CAN_UPLOAD");

    const validation = createDrillSchema.safeParse(rawData);
    if (!validation.success) return failure("INVALID_INPUT", validation.error.issues[0].message);

    const { mistakes, ...data } = validation.data;
    if ((await getSystemSettings()).inactiveCategories.includes(data.category)) return failure("INVALID_INPUT", CATEGORY_OFF);
    // Nur selbst hochgeladene Dateien, keine Links auf fremde Server oder Videos anderer User
    if (
      !isOwnUpload(data.videoUrl, "videos", user.id) ||
      (data.posterImage && !isOwnUpload(data.posterImage, "posters", user.id))
    ) {
      return failure("INVALID_INPUT", "Das Video wurde nicht über diese App hochgeladen.");
    }

    const { id } = await prisma.drill.create({
      data: {
        ...data,
        authorId: user.id,
        mistakes: { create: mistakes.map((mistake, order) => ({ ...mistake, order })) },
      },
      select: { id: true },
    });

    after(() => notifyAdmins(id, false));
    revalidatePath("/profile"); // Meine Einreichungen
    return { success: true, id };
  } catch (error) {
    return toFailure("createDrill", error, "Drill konnte nicht gespeichert werden.");
  }
}

/**
 * Überarbeiteten Drill erneut einreichen. Geht nur, solange ein Admin Änderungen angefordert hat.
 * Ohne revalidatePath: Sonst verschwände mit dem Knopf im Profil auch das Fenster samt Bestätigung.
 */
export async function resubmitDrill(id: string, rawData: CreateDrillInput): Promise<CreateDrillResult> {
  try {
    const user = await requireUser("CAN_UPLOAD");
    if (!isDrillId(id)) return failure("INVALID_INPUT", "Ungültige ID.");

    const validation = createDrillSchema.safeParse(rawData);
    if (!validation.success) return failure("INVALID_INPUT", validation.error.issues[0].message);
    const { mistakes, ...data } = validation.data;

    const where = { id, authorId: user.id, status: "REVISION_REQUESTED", deletedAt: null } as const;
    const current = await prisma.drill.findFirst({ where, select: { videoUrl: true, posterImage: true, category: true } });
    if (!current) return failure("NOT_FOUND", "Dieser Drill lässt sich nicht mehr überarbeiten.");
    // Die bisherige Kategorie darf bleiben, auch wenn sie inzwischen abgeschaltet ist
    if (data.category !== current.category && (await getSystemSettings()).inactiveCategories.includes(data.category)) {
      return failure("INVALID_INPUT", CATEGORY_OFF);
    }
    // Das bisherige Video darf bleiben, ein neues muss selbst hochgeladen sein
    if (
      (data.videoUrl !== current.videoUrl && !isOwnUpload(data.videoUrl, "videos", user.id)) ||
      (data.posterImage && data.posterImage !== current.posterImage && !isOwnUpload(data.posterImage, "posters", user.id))
    ) {
      return failure("INVALID_INPUT", "Das Video wurde nicht über diese App hochgeladen.");
    }

    const isSaved = await prisma.$transaction(async (tx) => {
      // Noch einmal mit where: Bei einem Doppelklick oder einer Entscheidung dazwischen passiert nichts
      const { count } = await tx.drill.updateMany({ where, data: { ...data, status: "PENDING" } });
      if (count === 0) return false;
      await tx.mistake.deleteMany({ where: { drillId: id } });
      await tx.mistake.createMany({ data: mistakes.map((mistake, order) => ({ ...mistake, order, drillId: id })) });
      await tx.drillReview.create({ data: { drillId: id, authorId: user.id, status: "PENDING" } });
      return true;
    });
    if (!isSaved) return failure("NOT_FOUND", "Dieser Drill lässt sich nicht mehr überarbeiten.");
    after(() => notifyAdmins(id, true));
    return { success: true, id };
  } catch (error) {
    return toFailure("resubmitDrill", error, "Drill konnte nicht gespeichert werden.");
  }
}

// ═══════════════════════════════════════════════════════════
// AUFRUFE ZÄHLEN
// Höchstens einmal pro User und Drill in 30 Minuten, damit Neuladen
// die Beliebtheit nicht verfälscht. Nur öffentliche Drills zählen.
// ═══════════════════════════════════════════════════════════

export async function incrementDrillView(id: string): Promise<IncrementDrillViewResult> {
  try {
    const user = await requireUser();
    if (!isDrillId(id)) return failure("INVALID_INPUT", "Ungültige ID.");

    // Ein einziges Statement: Ereignis und Zähler ändern sich zusammen oder gar nicht.
    // Rohes SQL, weil prisma.drill.update() bei jedem Aufruf auch updatedAt setzen würde.
    // Prisma speichert Zeiten als UTC ohne Zeitzone, daher AT TIME ZONE 'UTC'.
    // ponytail: zwei exakt gleichzeitige Aufrufe können doppelt zählen; Unique-Index je Zeitfenster, falls das stört
    const updated = await prisma.$executeRaw`
      WITH new_view AS (
        INSERT INTO "DrillView" ("id", "drillId", "userId", "createdAt")
        SELECT gen_random_uuid()::text, d."id", ${user.id}, now() AT TIME ZONE 'UTC'
        FROM "Drill" d
        WHERE d."id" = ${id}
          AND d."status" = 'APPROVED'
          AND d."deletedAt" IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM "DrillView" v
            WHERE v."drillId" = d."id"
              AND v."userId" = ${user.id}
              AND v."createdAt" > now() AT TIME ZONE 'UTC' - interval '30 minutes'
          )
        RETURNING "drillId"
      )
      UPDATE "Drill" SET "views" = "views" + 1
      FROM new_view WHERE "Drill"."id" = new_view."drillId"
    `;

    // Cache bewusst nicht leeren: Sonst würde jeder Aufruf die Bibliothek neu laden.
    return { success: true, counted: updated > 0 };
  } catch (error) {
    return toFailure("incrementDrillView", error, "Aufruf konnte nicht gezählt werden.");
  }
}

// ═══════════════════════════════════════════════════════════
// FAVORITEN
// ═══════════════════════════════════════════════════════════

/** Setzt den gewünschten Zustand statt umzuschalten: Doppelte Aufrufe schaden so nicht. */
export async function setFavorite(drillId: string, isFavorite: boolean): Promise<SetFavoriteResult> {
  try {
    const user = await requireUser();
    if (!isDrillId(drillId) || typeof isFavorite !== "boolean") {
      return failure("INVALID_INPUT", "Ungültige Anfrage.");
    }

    if (isFavorite) {
      const drill = await prisma.drill.findFirst({
        where: { id: drillId, status: "APPROVED", deletedAt: null },
        select: { id: true },
      });
      if (!drill) return failure("NOT_FOUND", "Drill nicht gefunden.");
      await prisma.favorite.createMany({ data: { userId: user.id, drillId }, skipDuplicates: true });
    } else {
      await prisma.favorite.deleteMany({ where: { userId: user.id, drillId } });
    }

    refresh(); // auch die Liste hinter dem Dialog, falls sie nach Favoriten filtert
    return { success: true };
  } catch (error) {
    return toFailure("setFavorite", error, "Favorit konnte nicht gespeichert werden.");
  }
}

// ═══════════════════════════════════════════════════════════
// DELETE — Soft-Delete (Entscheidung, siehe oben)
// ═══════════════════════════════════════════════════════════

export interface DeleteDrillResult {
  success: boolean;
  error?: string;
}

export async function deleteDrill(id: string): Promise<DeleteDrillResult> {
  try {
    const user = await requireUser();

    // FIX #8: Soft-Delete statt deleteMany — reversibel über den Admin-Papierkorb,
    // und keine kaskadierenden PlaylistDrill-Löschungen.
    const result = await prisma.drill.updateMany({
      where: {
        id,
        deletedAt: null,
        // Eigene Drills darf jeder löschen, fremde nur mit CAN_DELETE
        ...(roleHas(parseRole(user.role), "CAN_DELETE") ? {} : { authorId: user.id }),
      },
      data: { deletedAt: new Date() },
    });

    if (result.count === 0) {
      return { success: false, error: "Nicht berechtigt oder Drill nicht gefunden." };
    }

    updateTag("drills"); // Liste und Detailansicht
    revalidatePath("/drills");

    return { success: true };
  } catch (error) {
    return { success: false, error: actionError("deleteDrill", error, "Löschen fehlgeschlagen.") };
  }
}
