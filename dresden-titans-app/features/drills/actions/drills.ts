"use server";

import { refresh, revalidatePath, updateTag, unstable_cache } from "next/cache";
import { after } from "next/server";
import { cache as reactCache } from "react";
import { actionError, authErrorMessage, requireUser } from "@/features/auth/auth";
import { parseRole, roleHas } from "@/features/auth/roles";
import { prisma } from "@/shared/lib/prisma";
import { getSystemSettings } from "@/features/admin/system-settings";
import { isOwnUpload } from "@/shared/lib/r2";
import { notifyAdmins } from "@/features/admin/review-mails";
import type { Prisma, DrillStatus } from "@prisma/client";
import {
  createDrillSchema,
  getDrillsSchema,
  type CreateDrillInput,
  type DrillQuery,
  type GetDrillsInput,
} from "@/features/drills/validation";
import type {
  CategoryCounts,
  Drill,
  DrillErrorCode,
  DrillFailure,
  GetCategoryCountsResult,
  GetDrillResult,
  GetDrillsResult,
  IncrementDrillViewResult,
  PaginatedDrills,
  SetFavoriteResult,
} from "@/features/drills/types";
import { drillListArgs, drillSearchSql, searchStemsSql } from "@/features/drills/search";
import { findSnippet, highlightTerms } from "@/features/drills/highlight";

// ═══════════════════════════════════════════════════════════
// HELFER
// ═══════════════════════════════════════════════════════════

const CATEGORY_OFF = "Diese Kategorie ist gerade abgeschaltet. Bitte wähle eine andere.";

function failure(code: DrillErrorCode, error: string): DrillFailure {
  return { success: false, code, error };
}

/** Macht aus einer Exception eine typisierte Antwort; Unerwartetes landet im Server-Log */
function toFailure(action: string, error: unknown, fallback: string): DrillFailure {
  const authError = authErrorMessage(error);
  if (authError) return failure((error as Error).message as "UNAUTHORIZED" | "MAINTENANCE" | "FORBIDDEN", authError);
  console.error(`[${action}] Fehler:`, error);
  return failure("INTERNAL", fallback);
}

// Actions sind öffentliche Endpunkte, der Typ `string` gilt zur Laufzeit nicht
function isDrillId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 64;
}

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

const DRILL_DETAIL_SELECT = {
  id: true, title: true, category: true, level: true, subcategories: true,
  duration: true, players: true, objective: true, description: true, posterImage: true,
  videoUrl: true, keyPoints: true, constraints: true, execution: true, views: true,
  mistakes: { select: { error: true, fix: true }, orderBy: { order: "asc" } },
  tags: { select: { tag: { select: { name: true } } }, orderBy: { tag: { name: "asc" } } },
  createdAt: true, updatedAt: true,
  author: { select: { id: true, name: true, role: true, avatar: true } },
} satisfies Prisma.DrillSelect;

/** Datumswerte als Text, Tags als einfache Liste */
function serializeDrill<T extends Prisma.DrillGetPayload<{ select: typeof DRILL_DETAIL_SELECT }>>(drill: T) {
  return {
    ...drill,
    tags: drill.tags.map(({ tag }) => tag.name),
    createdAt: drill.createdAt.toISOString(),
    updatedAt: drill.updatedAt.toISOString(),
  };
}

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