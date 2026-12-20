import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsUrlSchema, drillsCsv, summarize, toCsv, type DrillStats } from "./analytics";

const drill = (over: Partial<DrillStats>): DrillStats => ({
  id: "d", title: "Drill", category: "SHOOTING", level: "ALL", authorId: "a", authorName: "Anna",
  createdAt: new Date("2026-12-01T23:30:00Z"), isNew: false, views: 0, viewsByOthers: 0, ...over,
});

test("Adresse: Unsinn fällt auf 30 Tage zurück", () => {
  assert.equal(analyticsUrlSchema.parse({ days: "abc" }).days, "30");
  assert.equal(analyticsUrlSchema.parse({}).days, "30");
  assert.equal(analyticsUrlSchema.parse({ days: "365" }).days, "365");
});

test("Zusammenfassung: leere Eingabe, leere Kategorien", () => {
  const s = summarize([]);
  assert.deepEqual([s.totalViews, s.newDrills, s.unseenDrills, s.topDrills.length, s.authors.length], [0, 0, 0, 0, 0]);
  assert.equal(s.categories.length, 7);
});

test("Zusammenfassung: Ranking, Autoren, Kategorien", () => {
  const input = [
    drill({ id: "1", title: "B", authorId: "a", views: 5, viewsByOthers: 2, isNew: true }),
    drill({ id: "2", title: "A", authorId: "b", authorName: "Anna", views: 5, viewsByOthers: 5 }),
    drill({ id: "3", title: "C", authorId: "b", authorName: "Anna", category: "DEFENSE", views: 0 }),
  ];
  const copy = structuredClone(input);
  const s = summarize(input);
  assert.deepEqual(input, copy);
  assert.deepEqual(s.topDrills.map((d) => d.id), ["2", "1"]); // gleich viele: nach Titel; ohne Aufruf fehlt
  assert.equal(s.authors.length, 2); // gleicher Name, getrennt
  assert.deepEqual(s.authors.map((a) => [a.id, a.drills, a.views]), [["b", 2, 5], ["a", 1, 2]]);
  assert.deepEqual([s.totalViews, s.newDrills, s.unseenDrills], [10, 1, 1]);
  assert.deepEqual(s.categories.slice(0, 2).map((c) => [c.key, c.drills, c.views]), [["SHOOTING", 2, 10], ["DEFENSE", 1, 0]]);
});

test("CSV: BOM, Anführungszeichen, Trenner, Zeilenende, Zahlen", () => {
  assert.equal(toCsv([["a\"b", 3], ["x;y", 0]]), '﻿"a""b";3\r\n"x;y";0');
});

test("CSV: Formeln werden entschärft", () => {
  for (const text of ["=1+1", "+1", "-1", "@a", "  =1", "\tx", "\rx", "\nx"]) {
    assert.match(toCsv([[text]]), /^﻿"'/, text);
  }
  assert.equal(toCsv([["normal"]]), '﻿"normal"');
});

test("Drill-CSV: Kopf, Sortierung, Dresdner Datum", () => {
  const lines = drillsCsv([drill({ title: "Z", views: 1 }), drill({ title: "Y", views: 4, viewsByOthers: 3 })]).split("\r\n");
  assert.equal(lines[0], '﻿"Titel";"Kategorie";"Level";"Coach";"Aufrufe";"Davon von anderen";"Eingereicht am"');
  assert.equal(lines[1], '"Y";"Shooting";"Alle Level";"Anna";4;3;"2026-12-02"');
});
