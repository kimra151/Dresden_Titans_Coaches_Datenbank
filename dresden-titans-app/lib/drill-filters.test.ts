import { test } from "node:test";
import assert from "node:assert/strict";
import { drillFiltersToQuery, drillsHref, visiblePages, withSearch } from "./drill-filters";
import { drillListArgs } from "./drill-search";
import { drillUrlSchema, getDrillsSchema } from "./validations/drill";

const parse = (query: string) => drillUrlSchema.parse(Object.fromEntries(new URLSearchParams(query)));

test("Filter überstehen den Weg in die Adresse und zurück", () => {
  const filters = parse("category=DEFENSE&subcategory=1V1,3V3&level=JBBL&favorites=1&search=100%25 %26 mehr&sort=title&view=list&page=3");
  assert.equal(filters.search, "100% & mehr");
  assert.deepEqual(filters.subcategories, ["1V1", "3V3"]);
  assert.equal(filters.favorites, true);
  assert.deepEqual(parse(drillFiltersToQuery(filters)), filters);
  assert.equal(drillFiltersToQuery(parse("")), "");
  assert.equal(drillsHref(parse("")), "/drills");
  assert.equal(drillsHref({ ...parse("view=list"), page: 2 }), "/drills?view=list&page=2");
});

test("kaputte Adressen fallen auf Standardwerte zurück", () => {
  const bad = { page: "-1", category: "FOO", level: "ALL", search: ["a", "b"], subcategory: "9V9,2V2", sort: "x", view: "x", favorites: "yes" };
  const filters = drillUrlSchema.parse(bad);
  assert.equal(drillFiltersToQuery(filters), "subcategory=2V2");
  assert.equal(parse(`search=${"a".repeat(200)}`).search.length, 100);
});

test("Sortierung: mit Suche Relevanz als Vorgabe, eigene Wahl bleibt", () => {
  assert.equal(parse("search=zone").sort, "relevance");
  assert.equal(drillFiltersToQuery(parse("search=zone")), "search=zone");
  assert.equal(parse("sort=relevance").sort, "newest");
  assert.equal(parse(drillFiltersToQuery(parse("search=zone&sort=newest"))).sort, "newest");

  assert.equal(withSearch(parse(""), "zone").sort, "relevance");
  assert.equal(withSearch(parse("search=zone"), "").sort, "newest");
  assert.equal(withSearch(parse("sort=title"), "zone").sort, "title");
  assert.equal(withSearch(parse("search=zone&sort=newest"), "zonen").sort, "newest");
});

test("Level-Filter zeigt auch Drills für alle Level", () => {
  assert.deepEqual(drillListArgs(getDrillsSchema.parse({ level: "JBBL" })).where.level, { in: ["JBBL", "ALL"] });
  assert.equal("level" in drillListArgs(getDrillsSchema.parse({})).where, false);
});

test("Seitenzahlen: aktuelle Seite immer dabei, Auslassung ersetzt mindestens zwei Seiten", () => {
  assert.deepEqual(visiblePages(3, 7), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(visiblePages(4, 10), [1, 2, 3, 4, 5, null, 10]);
  assert.deepEqual(visiblePages(5, 10), [1, null, 4, 5, 6, null, 10]);
  assert.deepEqual(visiblePages(7, 10), [1, null, 6, 7, 8, 9, 10]);

  for (let total = 1; total <= 20; total++) {
    for (let current = 1; current <= total; current++) {
      const pages = visiblePages(current, total);
      assert.equal(pages.length, Math.min(total, 7));
      assert.ok(pages.includes(current) && pages[0] === 1 && pages.at(-1) === total);
      pages.forEach((page, i) => {
        if (page === null) assert.ok(pages[i + 1]! - pages[i - 1]! > 2);
        else if (i > 0 && pages[i - 1] !== null) assert.equal(page, pages[i - 1]! + 1);
      });
    }
  }
});
