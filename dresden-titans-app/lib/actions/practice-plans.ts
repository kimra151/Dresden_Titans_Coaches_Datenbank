"use server";

import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function getCurrentUser() {
  /* 
  // PRODUKTIONS-CODE
  const { userId: clerkId } = await auth();
  if (!clerkId) throw new Error("UNAUTHORIZED");
  */

  // LOKALER TEST-CODE
  const clerkId = "local-test-user-123";
  if (!clerkId) throw new Error("Nicht authentifiziert");
  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) throw new Error("User nicht gefunden");
  return user;
}

// ═══════════════════════════════════════════════════════════════
// 1. ALLE PLÄNE DES USERS
// ═══════════════════════════════════════════════════════════════
export async function getPracticePlans() {
  try {
    const user = await getCurrentUser();
    const plans = await prisma.practicePlan.findMany({
      where: { authorId: user.id },
      include: {
        _count: { select: { items: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return { success: true as const, plans };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Laden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 2. EINZELNER PLAN MIT ITEMS
// ═══════════════════════════════════════════════════════════════
export async function getPracticePlan(id: string) {
  try {
    const user = await getCurrentUser();
    const plan = await prisma.practicePlan.findFirst({
      where: { id, authorId: user.id },
      include: {
        items: {
          orderBy: { order: "asc" },
          include: {
            drill: {
              select: {
                id: true,
                title: true,
                category: true,
                level: true,
                duration: true,
                players: true,
                objective: true,
                execution: true,
                keyPoints: true,
                posterImage: true,
                videoUrl: true,
                author: { select: { name: true, avatar: true, } },
                createdAt: true, // <--- DAS HIER HINZUFÜGEN!
              },
            },
          },
        },
      },
    });
    if (!plan) return { success: false as const, error: "Nicht gefunden." };
    return { success: true as const, plan };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Laden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 3. PLAN ERSTELLEN
// ═══════════════════════════════════════════════════════════════
export async function createPracticePlan(data: {
  title: string;
  team?: string;
  date?: Date;
  playerCount?: string;
  courtCount?: string;
  duration?: string;
  theme?: string;
}) {
  try {
    const user = await getCurrentUser();
    const plan = await prisma.practicePlan.create({
      data: { ...data, authorId: user.id },
    });
    revalidatePath("/player-dev/practice-plans");
    return { success: true as const, plan };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Erstellen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 4. PLAN AKTUALISIEREN (Meta + Items)
// ═══════════════════════════════════════════════════════════════
export async function updatePracticePlan(
  id: string,
  data: {
    title?: string;
    team?: string;
    date?: string;
    playerCount?: string;
    courtCount?: string;
    duration?: string;
    theme?: string;
    items?: Array<{
      id?: string;
      drillId?: string | null;
      customTitle?: string;
      customSetup?: string;
      customCues?: string;
      duration: number;
      order: number;
    }>;
  }
) {
  try {
    const user = await getCurrentUser();
    const { items, ...planData } = data;

    await prisma.practicePlan.updateMany({
      where: { id, authorId: user.id },
      data: planData,
    });

    if (items) {
      // Alte Items löschen und neue erstellen (einfacher als Upsert)
      await prisma.practicePlanItem.deleteMany({ where: { planId: id } });
      await prisma.practicePlanItem.createMany({
        data: items.map((item) => ({
          planId: id,
          drillId: item.drillId,
          customTitle: item.customTitle,
          customSetup: item.customSetup,
          customCues: item.customCues,
          duration: String(item.duration),
          order: item.order,
        })),
      });
    }

    revalidatePath("/player-dev/practice-plans");
    revalidatePath(`/player-dev/practice-plans/${id}`);
    return { success: true as const };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Speichern." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 5. PLAN LÖSCHEN
// ═══════════════════════════════════════════════════════════════
export async function deletePracticePlan(id: string) {
  try {
    const user = await getCurrentUser();
    await prisma.practicePlan.deleteMany({ where: { id, authorId: user.id } });
    revalidatePath("/player-dev/practice-plans");
    return { success: true as const };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Löschen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 6. USER PLAYLISTS FÜR SIDEBAR
// ═══════════════════════════════════════════════════════════════
export async function getPlaylistsForBuilder() {
  try {
    const user = await getCurrentUser();
    const playlists = await prisma.playlist.findMany({
      where: { authorId: user.id },
      include: {
        drills: {
          include: {
            drill: {
              select: {
                id: true,
                title: true,
                category: true,
                level: true,
                duration: true,
                players: true,
                objective: true,
                execution: true,
                keyPoints: true,
                posterImage: true,
                videoUrl: true,
                author: { select: { name: true } },
              },
            },
          },
          orderBy: { order: "asc" },
        },
      },
    });
    return { success: true as const, playlists };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Laden." };
  }
}
