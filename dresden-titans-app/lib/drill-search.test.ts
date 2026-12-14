import { test } from "node:test";
import assert from "node:assert/strict";
import { drillListArgs, drillSearchSql, searchWords } from "./drill-search";
import { DRILL_SORTS, getDrillsSchema } from "./validations/drill";

test("Suchwörter: ohne Doppelte, Platzhalter von LIKE wörtlich", () => {
  assert.deepEqual(searchWords("  Ecke  sprungwurf ecke "), ["ecke", "sprungwurf"]);
  const { values } = drillSearchSql("100% x_y");
  assert.ok(values.includes("%100\\%%") && values.includes("%x\\_y%"), JSON.stringify(values));
});

test("Suchtext ohne Treffer-IDs wirft, statt die ganze Bibliothek zu liefern", () => {
  const query = getDrillsSchema.parse({ search: "zone" });
  assert.throws(() => drillListArgs(query));
  assert.deepEqual(drillListArgs(query, undefined, []).where.id, { in: [] });
});

test("Bibliothek zeigt nur Freigegebenes, blättert richtig und sortiert eindeutig", () => {
  for (const sort of DRILL_SORTS) {
    const args = drillListArgs(getDrillsSchema.parse({ page: "3", limit: 10, sort }));
    assert.equal(args.where.status, "APPROVED");
    assert.equal(args.where.deletedAt, null);
    assert.deepEqual([args.skip, args.take], [20, 10]);
    assert.ok(args.orderBy.at(-1)?.id, `${sort} braucht die ID als letztes Kriterium`);
  }
});

test("ungültige Filter werden abgelehnt", () => {
  for (const bad of [{ page: 0 }, { page: 1.5 }, { limit: 51 }, { sort: "views; DROP" }, { subcategories: ["9V9"] }]) {
    assert.equal(getDrillsSchema.safeParse(bad).success, false, JSON.stringify(bad));
  }
});

test("Favoriten gelten nur für den angemeldeten User", () => {
  const query = getDrillsSchema.parse({ favorites: true });
  assert.deepEqual(drillListArgs(query, "u1").where.favorites, { some: { userId: "u1" } });
  assert.equal("favorites" in drillListArgs(query).where, false);
});
