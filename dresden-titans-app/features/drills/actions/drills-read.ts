"use server";

import { unstable_cache } from "next/cache";
import { cache as reactCache } from "react";

import { actionError, requireUser } from "@/features/auth/auth";
import { prisma } from "@/shared/lib/prisma";

import type { Prisma, DrillStatus } from "@prisma/client";

import { getDrillsSchema, type DrillQuery, type GetDrillsInput } from "@/features/drills/validation";
import type { CategoryCounts, Drill, GetCategoryCountsResult, GetDrillResult, GetDrillsResult, PaginatedDrills } from "@/features/drills/types";
import { drillListArgs, drillSearchSql, searchStemsSql } from "@/features/drills/search";

import { findSnippet, highlightTerms } from "@/features/drills/highlight";

import { DRILL_DETAIL_SELECT, failure, isDrillId, serializeDrill, toFailure } from "@/features/drills/drill-action-helpers";

// ═══════════════════════════════════════════════════════════
// READ (List) — ÖFFENTLICHE Bibliothek: nur APPROVED + nicht gelöscht
// ═══════════════════════════════════════════════════════════

// cache: Liste und Trefferzahlen einer Seite suchen nur einmal
const findSearchIds = reactCache(async (search: string): Promise<string[]> => {
  const rows = await prisma.$queryRaw<{ id: string }[]>(drillSearchSql(search));
  return rows.map(({ id }) => id);
});

async function fetchDrillList(query: DrillQuery, favoritedBy?: string): Promise<PaginatedDrills> {
  const { search } = query;
  const [searchIds, stems] = search
    ? await Promise.all([
        findSearchIds(search),
        prisma.$queryRaw<{ word: string; stems: string[] }[]>(searchStemsSql(search)),
      ])
    : [];
  const { where, orderBy, skip, take } = drillListArgs(query, favoritedBy, searchIds);

  // Nach Relevanz: Die Reihenfolge steckt in searchIds, die übrigen Filter kennt nur Prisma
  let total: number | undefined;
  let pageIds: string[] | undefined;
  if (searchIds && query.sort === "relevance") {
    const matches = await prisma.drill.findMany({ where, select: { id: true } });
    const matchIds = new Set(matches.map(({ id }) => id));
    total = matchIds.size;
    pageIds = searchIds.filter((id) => matchIds.has(id)).slice(skip, skip + take);
  }

  const pageArgs: Pick<Prisma.DrillFindManyArgs, "where" | "orderBy" | "skip" | "take"> = pageIds
    ? { where: { ...where, id: { in: pageIds } } }
    : { where, orderBy, skip, take };

  const [count, drills] = await Promise.all([
    total ?? prisma.drill.count({ where }),
    prisma.drill.findMany({
      ...pageArgs,
      select: {
        id: true, title: true, category: true, level: true, duration: true,
        objective: true, posterImage: true, videoUrl: true, createdAt: true,
        author: { select: { name: true, avatar: true } },
        // Nur für die Textstelle mit dem Treffer
        description: !!search, keyPoints: !!search, execution: !!search, constraints: !!search,
      },
    }),
  ]);
  if (pageIds) drills.sort((a, b) => pageIds.indexOf(a.id) - pageIds.indexOf(b.id));

  const terms = stems && highlightTerms(stems);
  return {
    drills: drills.map(({ description, keyPoints, execution, constraints, ...drill }) => ({
      ...drill,
      createdAt: drill.createdAt.toISOString(),
      ...(terms && {
        snippet: findSnippet(
          drill.title,
          [drill.objective, description, ...(keyPoints ?? []), ...(execution ?? []), constraints],
          terms,
        ),
      }),
    })),
    total: count,
    totalPages: Math.ceil(count / query.limit),
    page: query.page,
    hasMore: query.page * query.limit < count,
    ...(terms && { terms }),
  };
}

// Die Argumente gehören automatisch zum Cache-Schlüssel
const cachedDrillList = unstable_cache(fetchDrillList, ["drill-list-v3"], {
  revalidate: 60,
  tags: ["drills"],
});

export async function getDrills(rawParams: GetDrillsInput = {}): Promise<GetDrillsResult> {
  try {
    const user = await requireUser();

    const validation = getDrillsSchema.safeParse(rawParams);
    if (!validation.success) return failure("INVALID_INPUT", "Ungültige Parameter");

    const { subcategories, ...rest } = validation.data;
    // Gleiche Auswahl in anderer Reihenfolge soll denselben Cache-Eintrag treffen
    const query: DrillQuery = { ...rest, subcategories: [...new Set(subcategories)].sort() };

    // Favoriten gehören einem User und damit nie in den gemeinsamen Cache
    if (query.favorites) return { success: true, data: await fetchDrillList(query, user.id) };

    // Freitext nicht cachen: Jeder Suchbegriff wäre ein eigener, kaum genutzter Eintrag
    const data = await (query.search ? fetchDrillList(query) : cachedDrillList(query));
    return { success: true, data };
  } catch (error) {
    return toFailure("getDrills", error, "Drills konnten nicht geladen werden.");
  }
}

async function fetchCategoryCounts(query: DrillQuery, favoritedBy?: string): Promise<CategoryCounts> {
  const searchIds = query.search ? await findSearchIds(query.search) : undefined;
  const groups = await prisma.drill.groupBy({
    by: ["category"],
    where: drillListArgs(query, favoritedBy, searchIds).where,
    _count: true,
  });
  return Object.fromEntries(groups.map((group) => [group.category, group._count]));
}

const cachedCategoryCounts = unstable_cache(fetchCategoryCounts, ["drill-category-counts-v1"], {
  revalidate: 60,
  tags: ["drills"],
});

/** Treffer je Kategorie für Level, Spielform, Suche und Favoriten. Die gewählte Kategorie selbst zählt nicht mit. */
export async function getDrillCategoryCounts(
  rawParams: Pick<GetDrillsInput, "level" | "search" | "subcategories" | "favorites"> = {}
): Promise<GetCategoryCountsResult> {
  try {
    const user = await requireUser();

    const validation = getDrillsSchema
      .pick({ level: true, search: true, subcategories: true, favorites: true })
      .safeParse(rawParams);
    if (!validation.success) return failure("INVALID_INPUT", "Ungültige Parameter");

    const { level, search, subcategories, favorites } = validation.data;
    // Seite und Sortierung fest, damit sie keine eigenen Cache-Einträge erzeugen
    const query = getDrillsSchema.parse({
      level,
      search,
      subcategories: [...new Set(subcategories)].sort(),
    });

    if (favorites) return { success: true, counts: await fetchCategoryCounts(query, user.id) };

    const counts = await (query.search ? fetchCategoryCounts(query) : cachedCategoryCounts(query));
    return { success: true, counts };
  } catch (error) {
    return toFailure("getDrillCategoryCounts", error, "Trefferzahlen konnten nicht geladen werden.");
  }
}

// ═══════════════════════════════════════════════════════════
// READ (Single) — Sichtbarkeitsregeln:
// APPROVED + nicht gelöscht → öffentlich (gecacht)
// Nicht freigegeben → nur Author oder Admin (UNgecacht, private Felder)
// Gelöscht → niemand
// ═══════════════════════════════════════════════════════════

// Der Filter im where sorgt dafür, dass nie nicht-öffentliche Daten im Cache landen
const cachedPublicDrill = unstable_cache(
  async (id: string): Promise<Drill | null> => {
    const drill = await prisma.drill.findFirst({
      where: { id, deletedAt: null, status: "APPROVED" },
      select: DRILL_DETAIL_SELECT,
    });
    return drill && serializeDrill(drill);
  },
  ["drill-detail-v3"],
  { revalidate: 300, tags: ["drills"] }
);

export const getDrillById = reactCache(async (id: string): Promise<GetDrillResult> => {
  try {
    const viewer = await requireUser();
    if (!isDrillId(id)) return failure("INVALID_INPUT", "Ungültige ID.");

    // Ungecachte Meta-Abfrage (PK-Lookup, billig) entscheidet die Sichtbarkeit.
    // Autorisierung NIE in unstable_cache: Der Cache gilt für alle User.
    const meta = await prisma.drill.findUnique({
      where: { id },
      select: {
        status: true, deletedAt: true, authorId: true, adminComment: true,
        favorites: { where: { userId: viewer.id }, select: { userId: true } },
      },
    });
    if (!meta || meta.deletedAt) return failure("NOT_FOUND", "Drill nicht gefunden.");
    const isFavorite = meta.favorites.length > 0;

    if (meta.status === "APPROVED") {
      const drill = await cachedPublicDrill(id);
      if (!drill) return failure("NOT_FOUND", "Drill nicht gefunden.");
      return { success: true, drill, status: meta.status, adminComment: null, isFavorite };
    }

    // Nicht freigegeben: Author oder Admin. Alle anderen bekommen bewusst
    // "nicht gefunden", damit sie nicht erfahren, dass es den Drill gibt.
    if (viewer.role !== "ADMIN" && viewer.id !== meta.authorId) {
      return failure("NOT_FOUND", "Drill nicht gefunden.");
    }

    const drill = await prisma.drill.findUnique({ where: { id }, select: DRILL_DETAIL_SELECT });
    if (!drill) return failure("NOT_FOUND", "Drill nicht gefunden.");

    return {
      success: true,
      drill: serializeDrill(drill),
      status: meta.status,
      adminComment: meta.adminComment,
      isFavorite,
    };
  } catch (error) {
    return toFailure("getDrillById", error, "Drill konnte nicht geladen werden.");
  }
});

// ═══════════════════════════════════════════════════════════
// Eigene Drills (inkl. PENDING/REJECTED) für die persönliche
// Übersicht. Bewusst KEIN unstable_cache — per-User-Daten
// gehören NICHT in den Shared Cache.
// ═══════════════════════════════════════════════════════════

export const getMyDrills = reactCache(async (): Promise<{
  success: boolean;
  data?: Array<Drill & { status: DrillStatus; adminComment: string | null }>;
  error?: string;
}> => {
  try {
    const user = await requireUser();
    const drills = await prisma.drill.findMany({
      where: { authorId: user.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        ...DRILL_DETAIL_SELECT,
        status: true,
        adminComment: true,
      },
    });

    return {
      success: true,
      data: drills.map(serializeDrill),
    };
  } catch (error) {
    return { success: false, error: actionError("getMyDrills", error, "Eigene Drills konnten nicht geladen werden.") };
  }
});
