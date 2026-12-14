"use server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { toDay } from "@/lib/training-plan";
import { VISIBLE_DRILL, visiblePlaylistWhere } from "@/lib/playlist-access";
import {
  createPracticePlanSchema,
  idSchema,
  MAX_PLAN_ITEMS,
  planDateSchema,
  planDrillIdsSchema,
  updatePracticePlanSchema,
  type CreatePracticePlanInput,
  type UpdatePracticePlanInput,
} from "@/lib/validations/training";

// Was Editor und PDF von einem Drill brauchen
const PLAN_DRILL_SELECT = {
  id: true,
  title: true,
  category: true,
  duration: true,
  objective: true,
  execution: true,
  keyPoints: true,
} satisfies Prisma.DrillSelect;

export type PlanDrill = Prisma.DrillGetPayload<{ select: typeof PLAN_DRILL_SELECT }>;
export type PlanSummary = Extract<Awaited<ReturnType<typeof getPracticePlans>>, { success: true }>["plans"][number];
export type PlanDetail = Extract<Awaited<ReturnType<typeof getPracticePlan>>, { success: true }>["plan"];

// ═══════════════════════════════════════════════════════════════
// 1. ALLE PLÄNE DES USERS
// ═══════════════════════════════════════════════════════════════
export async function getPracticePlans() {
  try {
    const user = await requireUser();
    // ponytail: lädt alle Pläne (rund 150 pro Saison), bei Bedarf auf den sichtbaren Zeitraum begrenzen
    const plans = await prisma.practicePlan.findMany({
      where: { authorId: user.id },
      select: {
        id: true, title: true, team: true, theme: true, date: true, startTime: true, updatedAt: true,
        items: { select: { duration: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return {
      success: true as const,
      plans: plans.map(({ items, date, ...plan }) => ({
        ...plan,
        date: date && toDay(date),
        itemCount: items.length,
        minutes: items.reduce((sum, item) => sum + item.duration, 0),
      })),
    };
  } catch (error) {
    console.error("getPracticePlans error:", error);
    return { success: false as const, error: "Trainingspläne konnten nicht geladen werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 2. EINZELNER PLAN MIT ITEMS
// ═══════════════════════════════════════════════════════════════
export async function getPracticePlan(id: string) {
  try {
    const user = await requireUser();
    const plan = await prisma.practicePlan.findFirst({
      where: { id: idSchema.parse(id), authorId: user.id },
      select: {
        id: true, title: true, team: true, date: true, startTime: true, playerCount: true,
        courtCount: true, duration: true, theme: true, notes: true,
        items: {
          orderBy: { order: "asc" },
          select: {
            id: true, customTitle: true, customSetup: true, customCues: true, duration: true,
            drill: { select: PLAN_DRILL_SELECT },
          },
        },
      },
    });
    if (!plan) return { success: false as const, error: "Nicht gefunden." };
    return { success: true as const, plan: { ...plan, date: plan.date && toDay(plan.date) } };
  } catch (error) {
    console.error("getPracticePlan error:", error);
    return { success: false as const, error: "Fehler beim Laden." };
  }
}

/** Vollständige Drills für den Editor, in der Reihenfolge der IDs. Nicht Freigegebenes fehlt. */
export async function getPlanDrills(rawIds: string[]) {
  try {
    await requireUser();

    const validation = planDrillIdsSchema.safeParse(rawIds);
    if (!validation.success) return { success: false as const, error: validation.error.issues[0].message };

    const drills = await prisma.drill.findMany({
      where: { id: { in: validation.data }, ...VISIBLE_DRILL },
      select: PLAN_DRILL_SELECT,
    });
    const byId = new Map(drills.map((drill) => [drill.id, drill]));
    return { success: true as const, drills: validation.data.flatMap((id) => byId.get(id) ?? []) };
  } catch (error) {
    console.error("getPlanDrills error:", error);
    return { success: false as const, error: "Drills konnten nicht geladen werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 3. PLAN ERSTELLEN
// ═══════════════════════════════════════════════════════════════
export async function createPracticePlan(rawData: CreatePracticePlanInput) {
  try {
    const user = await requireUser();

    const validation = createPracticePlanSchema.safeParse(rawData);
    if (!validation.success) return { success: false as const, error: validation.error.issues[0].message };

    const plan = await prisma.practicePlan.create({
      data: { ...validation.data, authorId: user.id },
      select: { id: true },
    });
    revalidatePath("/practice-plans");
    return { success: true as const, planId: plan.id };
  } catch (error) {
    console.error("createPracticePlan error:", error);
    return { success: false as const, error: "Fehler beim Erstellen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// PLAN AUS EINER PLAYLIST ERSTELLEN (eigene oder geteilte)
// Der Plan ist eine Kopie und gehört dem, der ihn anlegt.
// ═══════════════════════════════════════════════════════════════
export async function createPracticePlanFromPlaylist(rawPlaylistId: string) {
  try {
    const user = await requireUser();

    const playlist = await prisma.playlist.findFirst({
      where: { id: idSchema.parse(rawPlaylistId), ...visiblePlaylistWhere(user) },
      select: {
        title: true,
        drills: {
          where: { drill: VISIBLE_DRILL },
          orderBy: { order: "asc" },
          select: { drill: { select: { id: true, title: true, duration: true } } },
        },
      },
    });
    if (!playlist) return { success: false as const, error: "Playlist nicht gefunden." };
    if (playlist.drills.length === 0) return { success: false as const, error: "Die Playlist ist leer." };
    if (playlist.drills.length > MAX_PLAN_ITEMS) {
      return { success: false as const, error: `Ein Trainingsplan fasst höchstens ${MAX_PLAN_ITEMS} Übungen.` };
    }

    const plan = await prisma.practicePlan.create({
      data: {
        title: playlist.title,
        authorId: user.id,
        items: {
          create: playlist.drills.map(({ drill }, order) => ({
            drillId: drill.id,
            customTitle: drill.title,
            duration: drill.duration,
            order,
          })),
        },
      },
      select: { id: true },
    });
    revalidatePath("/practice-plans");
    return { success: true as const, planId: plan.id };
  } catch (error) {
    console.error("createPracticePlanFromPlaylist error:", error);
    return { success: false as const, error: "Trainingsplan konnte nicht erstellt werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 4. PLAN AKTUALISIEREN (Meta + Items)
// ═══════════════════════════════════════════════════════════════
export async function updatePracticePlan(rawId: string, rawData: UpdatePracticePlanInput) {
  try {
    const user = await requireUser();

    const id = idSchema.parse(rawId);
    const validation = updatePracticePlanSchema.safeParse(rawData);
    if (!validation.success) return { success: false as const, error: validation.error.issues[0].message };
    const { items, ...planData } = validation.data;

    // Neue Drills müssen freigegeben sein. Was schon im Plan steht, darf bleiben,
    // auch wenn der Drill inzwischen abgelehnt oder gelöscht wurde.
    const drillIds = [...new Set(items?.flatMap((item) => item.drillId ?? []))];
    const drills = await prisma.drill.findMany({
      where: {
        id: { in: drillIds },
        OR: [
          VISIBLE_DRILL,
          { practicePlanItems: { some: { planId: id, plan: { authorId: user.id } } } },
        ],
      },
      select: { id: true, title: true },
    });
    if (drills.length !== drillIds.length) {
      return { success: false as const, error: "Ein Drill im Plan ist nicht mehr verfügbar. Bitte entferne ihn." };
    }
    const drillTitles = new Map(drills.map((drill) => [drill.id, drill.title]));

    // Alles oder nichts: Scheitert das Anlegen der Übungen, bleiben die alten erhalten
    const isSaved = await prisma.$transaction(async (tx) => {
      const updated = await tx.practicePlan.updateMany({
        where: { id, authorId: user.id },
        data: planData,
      });
      // Ohne diese Prüfung ließen sich die Items fremder Pläne überschreiben
      if (updated.count === 0) return false;

      if (items) {
        // Alte Items löschen und neue erstellen (einfacher als Upsert)
        await tx.practicePlanItem.deleteMany({ where: { planId: id } });
        await tx.practicePlanItem.createMany({
          data: items.map(({ drillId, customTitle, ...item }, order) => ({
            ...item,
            planId: id,
            drillId,
            customTitle: drillId ? drillTitles.get(drillId) : customTitle,
            order,
          })),
        });
      }
      return true;
    });
    if (!isSaved) return { success: false as const, error: "Nicht gefunden." };

    revalidatePath("/practice-plans");
    revalidatePath(`/practice-plans/${id}`);
    return { success: true as const };
  } catch (error) {
    console.error("updatePracticePlan error:", error);
    return { success: false as const, error: "Fehler beim Speichern." };
  }
}

// ═══════════════════════════════════════════════════════════════
// PLAN DUPLIZIEREN
// ═══════════════════════════════════════════════════════════════
export async function duplicatePracticePlan(rawId: string, rawDate: string) {
  try {
    const user = await requireUser();

    const date = planDateSchema.safeParse(rawDate);
    if (!date.success) return { success: false as const, error: date.error.issues[0].message };

    const original = await prisma.practicePlan.findFirst({
      where: { id: idSchema.parse(rawId), authorId: user.id },
      omit: { id: true, createdAt: true, updatedAt: true },
      include: { items: { orderBy: { order: "asc" }, omit: { id: true, planId: true } } },
    });
    if (!original) return { success: false as const, error: "Nicht gefunden." };

    const copy = await prisma.practicePlan.create({
      data: {
        ...original,
        // Ohne Datum ließen sich Original und Kopie in der Liste nicht unterscheiden
        title: date.data ? original.title : `${original.title.slice(0, 112)} (Kopie)`,
        date: date.data,
        items: { createMany: { data: original.items } },
      },
      select: { id: true },
    });
    revalidatePath("/practice-plans");
    return { success: true as const, planId: copy.id };
  } catch (error) {
    console.error("duplicatePracticePlan error:", error);
    return { success: false as const, error: "Trainingsplan konnte nicht dupliziert werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 5. PLAN LÖSCHEN
// ═══════════════════════════════════════════════════════════════
export async function deletePracticePlan(id: string) {
  try {
    const user = await requireUser();
    await prisma.practicePlan.deleteMany({ where: { id: idSchema.parse(id), authorId: user.id } });
    revalidatePath("/practice-plans");
    return { success: true as const };
  } catch (error) {
    console.error("deletePracticePlan error:", error);
    return { success: false as const, error: "Fehler beim Löschen." };
  }
}
