import { Prisma } from "@prisma/client";
import type { DrillQuery, DrillSort } from "@/features/drills/validation";

/** Die einzelnen Suchwörter, ohne Doppelte */
export function searchWords(search: string): string[] {
  return [...new Set(search.toLowerCase().split(/\s+/).filter(Boolean))];
}

/**
 * IDs aller freigegebenen Drills zum Suchtext, beste Treffer zuerst. Jedes Wort muss vorkommen,
 * egal wo und in welcher Reihenfolge: als Wortstamm ("Würfe" findet "Wurf", über searchVector)
 * oder als Wortteil in Titel, Ziel oder Beschreibung ("wurf" findet "Sprungwurf", über Trigram).
 * Füllwörter ("aus der") zählen nur, wenn die Suche aus nichts anderem besteht.
 * ponytail: liefert alle Treffer ohne LIMIT, bei mehreren zehntausend Drills in SQL blättern.
 */
export function drillSearchSql(search: string): Prisma.Sql {
  const words = searchWords(search).map((word) => {
    const stem = Prisma.sql`plainto_tsquery('german', ${word})`;
    // % und _ sind in LIKE Platzhalter und müssen wörtlich gesucht werden
    const part = word.replace(/[\\%_]/g, "\\$&");
    // Der Stamm als Wortteil: "Würfe" findet damit auch "Sprungwurf"
    const parts = Prisma.sql`ANY(ARRAY[${`%${part}%`}, '%' || (ts_lexize('german_stem', ${part}))[1] || '%'])`;
    return {
      match: Prisma.sql`(
        "searchVector" @@ ${stem}
        OR "title" ILIKE ${parts} OR "objective" ILIKE ${parts} OR "description" ILIKE ${parts}
        OR (numnode(${stem}) = 0 AND numnode(plainto_tsquery('german', ${search})) > 0)
      )`,
      // ts_rank kennt keine Wortteile, deshalb der Zuschlag. Gewichte in der Reihenfolge D, C, B, A.
      score: Prisma.sql`ts_rank('{0.05, 0.1, 0.4, 1}', "searchVector", ${stem})
        + CASE WHEN "title" ILIKE ${parts} THEN 1 WHEN "objective" ILIKE ${parts} THEN 0.3 ELSE 0 END`,
    };
  });

  return Prisma.sql`
    SELECT "id" FROM "Drill"
    WHERE "status" = 'APPROVED' AND "deletedAt" IS NULL
      AND ${Prisma.join(words.map(({ match }) => match), " AND ")}
    ORDER BY ${Prisma.join(words.map(({ score }) => score), " + ")} DESC, "createdAt" DESC, "id" DESC`;
}

/** Wortstämme je Suchwort, wie Postgres sie vergleicht. Bei Füllwörtern ist die Liste leer. */
export function searchStemsSql(search: string): Prisma.Sql {
  return Prisma.sql`
    SELECT word, tsvector_to_array(to_tsvector('german', word)) AS stems
    FROM unnest(${searchWords(search)}::text[]) AS word`;
}

// Die ID am Ende macht die Reihenfolge eindeutig. Ohne sie können Drills mit
// gleichem Wert beim Blättern doppelt auftauchen oder fehlen.
// Bewusst kein Index auf `views`: Jeder gezählte Aufruf müsste sonst alle Indizes
// der Zeile neu schreiben, auch die Trigram-Indizes.
// Nach Relevanz sortiert fetchDrillList selbst, anhand von drillSearchSql.
const ORDER_BY: Record<Exclude<DrillSort, "relevance">, Prisma.DrillOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }, { id: "desc" }],
  oldest: [{ createdAt: "asc" }, { id: "asc" }],
  popular: [{ views: "desc" }, { id: "desc" }],
  title: [{ title: "asc" }, { id: "asc" }],
};

/**
 * Abfrage für die öffentliche Bibliothek: nur freigegeben und nicht gelöscht.
 * favoritedBy: nur Favoriten dieses Users. Kommt aus der Anmeldung, nie aus der Anfrage.
 * searchIds: Treffer aus drillSearchSql. Pflicht bei Suchtext, sonst käme die ganze Bibliothek zurück.
 */
export function drillListArgs(
  { page, limit, category, level, search, subcategories, sort }: DrillQuery,
  favoritedBy?: string,
  searchIds?: string[],
) {
  if (search && !searchIds) throw new Error("searchIds fehlt");
  return {
    where: {
      deletedAt: null,
      status: "APPROVED",
      category,
      // Drills für "Alle Level" passen zu jeder Altersgruppe
      ...(level ? { level: { in: [level, "ALL"] } } : {}),
      ...(subcategories?.length ? { subcategories: { hasSome: subcategories } } : {}),
      ...(favoritedBy ? { favorites: { some: { userId: favoritedBy } } } : {}),
      ...(search ? { id: { in: searchIds } } : {}),
    },
    orderBy: ORDER_BY[sort === "relevance" ? "newest" : sort],
    skip: (page - 1) * limit,
    take: limit,
  } satisfies Prisma.DrillFindManyArgs;
}
