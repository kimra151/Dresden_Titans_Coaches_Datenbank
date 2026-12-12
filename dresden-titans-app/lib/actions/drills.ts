"use server";

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cache as reactCache } from "react";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import type { Prisma, DrillStatus } from "@prisma/client";
import {
  createDrillSchema,
  getDrillsSchema,
  type CreateDrillInput,
  type GetDrillsInput,
} from "@/lib/validations/drill";
import type { Drill, PaginatedDrills } from "@/lib/types/drill";

// ═══════════════════════════════════════════════════════════
// HELFER
// ═══════════════════════════════════════════════════════════

async function getOrCreateUser() {
  const { userId: clerkId } = await auth();
  if (!clerkId) throw new Error("UNAUTHORIZED");

  let user = await prisma.user.findUnique({
    where: { clerkId },
    select: { id: true, role: true },
  });

  if (!user) {
    user = await prisma.user.create({
      data: { clerkId, name: "Trainer", role: "Trainer" },
      select: { id: true, role: true },
    });
  }

  return user;
}

// Fix #5: Cache-Tags an EINER Stelle pflegen
function revalidateDrillCaches(ids: string[] = []) {
  revalidateTag("drills");
  for (const id of ids) revalidateTag(`drill-${id}`);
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
        subcategories: data.subcategories ?? [],
        objective: data.objective,
        videoUrl: data.videoUrl,
        posterImage: data.posterImage ?? null,
        keyPoints: data.keyPoints,
        execution: data.execution,        // FIX #2: Pflichtfeld — ohne wirft jeder Create
        constraints: data.constraints ?? null,
        duration: data.duration,          // FIX #7: User-Input statt hardcodierter 10
        players: data.players,
        authorId: user.id,                // FIX #1: echter Author statt Test-User-Connect
      },
      include: {
        author: { select: { id: true, name: true, role: true, avatar: true } },
      },
    });

    const serializedDrill = {
      ...newDrill,
      createdAt: newDrill.createdAt.toISOString(),
      updatedAt: newDrill.updatedAt.toISOString(),
    };

    revalidatePath("/player-dev/drills");
    revalidatePath("/");
    revalidateDrillCaches(); // FIX #5: single-arg, zentral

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
// READ (List) — ÖFFENTLICHE Bibliothek: nur APPROVED + nicht gelöscht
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

      const { page, limit, category, level, search, subcategories } = validation.data;
      const skip = (page - 1) * limit;

      // FIX #11: "none"-Kollision eliminiert — Suchwert wird mit Präfix versehen
      const cKey = category ?? "all";
      const lKey = level ?? "all";
      const sKey = search ? `q:${search}` : "q:-";
      const subKey =
        subcategories && subcategories.length > 0 ? subcategories.slice().sort().join("-") : "all";

      const cachedFetch = unstable_cache(
        async () => {
          // FIX #3: Öffentliche Bibliothek sieht NUR freigegebene, nicht gelöschte Drills
          const where: Prisma.DrillWhereInput = {
            deletedAt: null,
            status: "APPROVED",
          };

          if (category) where.category = category;
          if (level) where.level = level;
          if (search) {
            where.OR = [
              { title: { contains: search, mode: "insensitive" } },
              { objective: { contains: search, mode: "insensitive" } },
            ];
          }
          if (subcategories && subcategories.length > 0) {
            where.subcategories = { hasSome: subcategories };
          }

          const [total, drills] = await Promise.all([
            prisma.drill.count({ where }),
            prisma.drill.findMany({
              where,
              skip,
              take: limit,
              orderBy: { createdAt: "desc" },
              select: {
                id: true, title: true, category: true, level: true,
                subcategories: true, duration: true, players: true,
                objective: true, posterImage: true, videoUrl: true,
                createdAt: true, updatedAt: true,
                author: { select: { name: true, avatar: true, role: true } },
              },
            }),
          ]);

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
        [`drills-${page}-${limit}-${cKey}-${lKey}-${sKey}-${subKey}`],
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
// READ (Single) — Sichtbarkeitsregeln (Entscheidung, siehe oben):
// APPROVED + nicht gelöscht → öffentlich (gecacht)
// Nicht freigegeben → nur Author oder Admin (UNgecacht, private Felder)
// Gelöscht → niemand
// ═══════════════════════════════════════════════════════════

export interface GetDrillResult {
  success: boolean;
  drill?: Drill;
  status?: DrillStatus;
  adminComment?: string | null;
  error?: string;
}

const DRILL_DETAIL_SELECT = {
  id: true, title: true, category: true, level: true, subcategories: true,
  duration: true, players: true, objective: true, posterImage: true,
  videoUrl: true, keyPoints: true, constraints: true, execution: true,
  mistakeError: true, mistakeFix: true, createdAt: true, updatedAt: true,
  author: { select: { id: true, name: true, role: true, avatar: true } },
} satisfies Prisma.DrillSelect;

export const getDrillById = reactCache(
  async (id: string): Promise<GetDrillResult> => {
    try {
      if (typeof id !== "string" || !id) {
        return { success: false, error: "Ungültige ID." };
      }

      // 1. Ungecachte Meta-Abfrage (PK-Lookup, billig) — entscheidet die Sichtbarkeit.
      //    Wichtig: Autorisierung NIE in unstable_cache — der Shared Cache darf
      //    keine per-User-Entscheidungen enthalten.
      const meta = await prisma.drill.findUnique({
        where: { id },
        select: { status: true, deletedAt: true, authorId: true },
      });

      if (!meta || meta.deletedAt) {
        return { success: false, error: "Drill nicht gefunden." };
      }

      // 2a. Öffentlicher Fall: gecacht — mit Where-Guards, damit der Cache
      //     niemals nicht-öffentliche Daten enthalten kann.
      if (meta.status === "APPROVED") {
        const cachedFetch = unstable_cache(
          async () => {
            const drill = await prisma.drill.findFirst({
              where: { id, deletedAt: null, status: "APPROVED" },
              select: DRILL_DETAIL_SELECT,
            });
            if (!drill) return null;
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
        if (!drill) return { success: false, error: "Drill nicht gefunden." };
        return { success: true, drill, status: "APPROVED" };
      }

      // 2b. Nicht freigegeben: Author oder Admin — bewusst 404-Semantik für alle
      //     anderen (Existenz nicht verraten). Ungecacht, inkl. adminComment.
      const viewer = await getOrCreateUser();
      const isAdmin = viewer.role === "ADMIN";
      if (!isAdmin && viewer.id !== meta.authorId) {
        return { success: false, error: "Drill nicht gefunden." };
      }

      const drill = await prisma.drill.findUnique({
        where: { id },
        select: {
          ...DRILL_DETAIL_SELECT,
          adminComment: true,
          // adminNotes sind INTERN — nur Admins bekommen sie
          ...(isAdmin ? { adminNotes: true } : {}),
        },
      });
      if (!drill) return { success: false, error: "Drill nicht gefunden." };

      const serialized = {
        ...drill,
        createdAt: drill.createdAt.toISOString(),
        updatedAt: drill.updatedAt.toISOString(),
      } as unknown as Drill;

      return {
        success: true,
        drill: serialized,
        status: meta.status,
        adminComment: drill.adminComment ?? null,
      };
    } catch (error) {
      if (error instanceof Error && error.message === "UNAUTHORIZED") {
        return { success: false, error: "Nicht authentifiziert." };
      }
      console.error("[getDrillById] Fehler:", error);
      return { success: false, error: "Drill konnte nicht geladen werden." };
    }
  }
);

// ═══════════════════════════════════════════════════════════
// Eigene Drills (inkl. PENDING/REJECTED) für die persönliche
// Übersicht. Bewusst KEIN unstable_cache — per-User-Daten
// gehören NICHT in den Shared Cache.
// ═══════════════════════════════════════════════════════════

export const getMyDrills = reactCache(async (): Promise<{
  success: boolean;
  data?: Array<Drill & { status: DrillStatus }>;
  error?: string;
}> => {
  try {
    const user = await getOrCreateUser();
    const drills = await prisma.drill.findMany({
      where: { authorId: user.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        ...DRILL_DETAIL_SELECT,
        status: true,
      },
    });

    return {
      success: true,
      data: drills.map((d) => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
      })) as unknown as Array<Drill & { status: DrillStatus }>,
    };
  } catch (error) {
    console.error("[getMyDrills] Fehler:", error);
    return { success: false, error: "Eigene Drills konnten nicht geladen werden." };
  }
});

// ═══════════════════════════════════════════════════════════
// DELETE — Soft-Delete (Entscheidung, siehe oben)
// ═══════════════════════════════════════════════════════════

export interface DeleteDrillResult {
  success: boolean;
  error?: string;
}

export async function deleteDrill(id: string): Promise<DeleteDrillResult> {
  try {
    const user = await getOrCreateUser();

    // FIX #8: Soft-Delete statt deleteMany — reversibel über den Admin-Papierkorb,
    // und keine kaskadierenden PlaylistDrill-Löschungen.
    const result = await prisma.drill.updateMany({
      where: { id, authorId: user.id, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    if (result.count === 0) {
      return { success: false, error: "Nicht berechtigt oder Drill nicht gefunden." };
    }

    revalidateDrillCaches([id]); // FIX #5 + #6: Tag + Detail-Tag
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