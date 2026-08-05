"use server";

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cache as reactCache } from "react";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  createDrillSchema,
  getDrillsSchema,
  type CreateDrillInput,
  type GetDrillsInput,
} from "@/lib/validations/drill";
import type { Drill, PaginatedDrills } from "@/lib/types/drill";

// ═══════════════════════════════════════════════════════════
// HILFSFUNKTION: Aktuellen User holen oder erstellen
// ═══════════════════════════════════════════════════════════

async function getOrCreateUser() {
  /* 
  // PRODUKTIONS-CODE (Aktivieren, wenn Clerk bereit ist)
  const { userId: clerkId } = await auth();
  if (!clerkId) throw new Error("UNAUTHORIZED");
  */

  // LOKALER TEST-CODE
  const clerkId = "local-test-user-123";

  let user = await prisma.user.findUnique({
    where: { clerkId },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        clerkId,
        name: "Trainer",
        role: "Trainer",
      },
    });
  }

  return user;
}

// ═══════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════

export interface CreateDrillResult {
  success: boolean;
  drill?: Drill;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createDrill(rawData: CreateDrillInput): Promise<CreateDrillResult> {
  try {
    const user = await getOrCreateUser();

    const validation = createDrillSchema.safeParse(rawData);
    if (!validation.success) {
      return {
        success: false,
        error: "Validierungsfehler",
        fieldErrors: validation.error.flatten().fieldErrors,
      };
    }

    const data = validation.data;

    const newDrill = await prisma.drill.create({
      data: {
        title: data.title,
        category: data.category,
        level: data.level,
        objective: data.objective,
        videoUrl: data.videoUrl,
        posterImage: data.posterImage ?? null,
        keyPoints: data.keyPoints,
        constraints: data.constraints ?? null,
        duration: Number(data.duration),
        players: data.players,
        authorId: user.id,
      },
      include: {
        author: {
          select: { id: true, name: true, role: true, avatar: true },
        },
      },
    });

    const serializedDrill = {
      ...newDrill,
      createdAt: newDrill.createdAt.toISOString(),
      updatedAt: newDrill.updatedAt.toISOString(),
    };

    // Revalidiere Pfade UND den Cache-Tag für die Listen
    revalidatePath("/player-dev/drills");
    revalidatePath("/");
    revalidateTag("drills", "default");

    return { success: true, drill: serializedDrill as unknown as Drill };
  } catch (error) {
    console.error("[createDrill] Fehler:", error);
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { success: false, error: "Nicht authentifiziert." };
    }
    return { success: false, error: "Drill konnte nicht gespeichert werden." };
  }
}

// ═══════════════════════════════════════════════════════════
// READ (List) - MIT REACT & NEXT.JS CACHING
// ═══════════════════════════════════════════════════════════

export interface GetDrillsResult {
  success: boolean;
  data?: PaginatedDrills;
  error?: string;
}

export const getDrills = reactCache(
  async (rawParams?: GetDrillsInput): Promise<GetDrillsResult> => {
    try {
      const validation = getDrillsSchema.safeParse(rawParams ?? {});
      if (!validation.success) {
        return { success: false, error: "Ungültige Parameter" };
      }

      const { page, limit, category, level, search } = validation.data;
      const skip = (page - 1) * limit;

      // Sichere Cache-Keys (undefined Werte zu Strings machen, um Kollisionen zu vermeiden)
      const cKey = category ?? "all";
      const lKey = level ?? "all";
      const sKey = search ?? "none";

      const cachedFetch = unstable_cache(
        async () => {
          // Typsicherer Where-Clause statt "any"
          const where: Prisma.DrillWhereInput = {};

          if (category) where.category = category;
          if (level) where.level = level;
          if (search) {
            where.OR = [
              { title: { contains: search, mode: "insensitive" } },
              { objective: { contains: search, mode: "insensitive" } },
            ];
          }

          // PARALLEL: Count + Data gleichzeitig
          const [total, drills] = await Promise.all([
            prisma.drill.count({ where }),
            prisma.drill.findMany({
              where,
              skip,
              take: limit,
              orderBy: { createdAt: "desc" },
              // NUR benötigte Felder → weniger Daten über Netzwerk
              select: {
                id: true,
                title: true,
                category: true,
                level: true,
                duration: true,
                players: true,
                objective: true,
                posterImage: true,
                videoUrl: true,
                createdAt: true,
                updatedAt: true,
                author: {
                  select: {
                    name: true,
                    avatar: true,
                    role: true,
                  },
                },
              },
            }),
          ]);

          // Serialisierung VOR dem Cachen (wichtig für Next.js Server -> Client Übergabe)
          const serializedDrills = drills.map((drill) => ({
            ...drill,
            createdAt: drill.createdAt.toISOString(),
            updatedAt: drill.updatedAt.toISOString(),
          })) as unknown as Drill[];

          return {
            drills: serializedDrills,
            total,
            totalPages: Math.ceil(total / limit),
            page,
            hasMore: skip + drills.length < total,
          };
        },
        [`drills-${page}-${limit}-${cKey}-${lKey}-${sKey}`],
        { revalidate: 60, tags: ["drills"] }
      );

      const data = await cachedFetch();

      return { success: true, data };
    } catch (error) {
      console.error("[getDrills] Fehler:", error);
      return { success: false, error: "Drills konnten nicht geladen werden." };
    }
  }
);

// ═══════════════════════════════════════════════════════════
// READ (Single) - MIT REACT & NEXT.JS CACHING
// ═══════════════════════════════════════════════════════════

export interface GetDrillResult {
  success: boolean;
  drill?: Drill;
  error?: string;
}

export const getDrillById = reactCache(
  async (id: string): Promise<GetDrillResult> => {
    try {
      const cachedFetch = unstable_cache(
        async () => {
          const drill = await prisma.drill.findUnique({
            where: { id },
            select: {
              id: true,
              title: true,
              category: true,
              level: true,
              duration: true,
              players: true,
              objective: true,
              posterImage: true,
              videoUrl: true,
              keyPoints: true,
              constraints: true,
              execution: true,      // <--- HINZUGEFÜGT
              mistakeError: true,   // <--- HINZUGEFÜGT
              mistakeFix: true,
              createdAt: true,
              updatedAt: true,
              author: {
                select: { id: true, name: true, role: true, avatar: true },
              },
            },
          });

          if (!drill) return null;

          // Serialisierung für den Client
          return {
            ...drill,
            createdAt: drill.createdAt.toISOString(),
            updatedAt: drill.updatedAt.toISOString(),
          } as unknown as Drill;
        },
        [`drill-${id}`],
        { revalidate: 300, tags: [`drill-${id}`, "drills"] }
      );

      const drill = await cachedFetch();

      if (!drill) {
        return { success: false, error: "Drill nicht gefunden." };
      }

      return { success: true, drill };
    } catch (error) {
      console.error("[getDrillById] Fehler:", error);
      return { success: false, error: "Drill konnte nicht geladen werden." };
    }
  }
);

// ═══════════════════════════════════════════════════════════
// DELETE
// ═══════════════════════════════════════════════════════════

export interface DeleteDrillResult {
  success: boolean;
  error?: string;
}

export async function deleteDrill(id: string): Promise<DeleteDrillResult> {
  try {
    const user = await getOrCreateUser();

    // PERFORMANCE: deleteMany prüft gleichzeitig die Ownership und löscht den Drill.
    // Wenn result.count === 0 ist, gehörte der Drill dem User nicht oder existierte nicht.
    const result = await prisma.drill.deleteMany({
      where: { id, authorId: user.id },
    });

    if (result.count === 0) {
      return { success: false, error: "Nicht berechtigt oder Drill nicht gefunden." };
    }

    revalidateTag(`drill-${id}`, "default");
    revalidateTag("drills", "default");
    revalidatePath("/player-dev/drills");

    return { success: true };
  } catch (error) {
    console.error("[deleteDrill] Fehler:", error);

    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return { success: false, error: "Nicht authentifiziert." };
    }

    return { success: false, error: "Löschen fehlgeschlagen." };
  }
}