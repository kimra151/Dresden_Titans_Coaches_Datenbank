import { test } from "node:test";
import assert from "node:assert/strict";
import { filterPresetSchema, MAX_PRESETS, parsePresets, presetFilters, presetQuery, upsertPreset } from "./filter-presets";

test("Preset merkt sich Filter und Sortierung, aber weder Seite noch Ansicht", () => {
  const query = "category=DEFENSE&subcategory=3V3&level=JBBL&search=zone&favorites=1&sort=title";
  assert.equal(presetQuery(presetFilters(`${query}&view=list&page=3`)), query);
});

test("Preset überschreibt auch Filter, die es selbst nicht setzt", () => {
  const merged = { ...presetFilters("category=DEFENSE&level=JBBL"), ...presetFilters("favorites=1") };
  assert.equal(presetQuery(merged), "favorites=1");
});

test("Prüfung: Name und mindestens ein gültiger Filter sind Pflicht", () => {
  assert.deepEqual(filterPresetSchema.parse({ name: " Zone ", query: "search=zone&category=FOO&page=2" }), {
    name: "Zone",
    query: "search=zone",
  });
  assert.equal(filterPresetSchema.safeParse({ name: " ", query: "search=zone" }).success, false);
  assert.equal(filterPresetSchema.safeParse({ name: "Leer", query: "category=FOO&view=list" }).success, false);
  assert.equal(filterPresetSchema.safeParse({ name: "a".repeat(41), query: "search=zone" }).success, false);
  // Der längste erlaubte Suchtext passt auch kodiert hinein
  assert.equal(filterPresetSchema.safeParse({ name: "Lang", query: presetQuery(presetFilters(`search=${"籃".repeat(100)}`)) }).success, true);
});

test("gleicher Name ersetzt den Eintrag an seinem Platz", () => {
  const list = [
    { name: "Zone", query: "search=zone" },
    { name: "JBBL", query: "level=JBBL" },
  ];
  assert.deepEqual(upsertPreset(list, { name: "zone", query: "favorites=1" }), [{ name: "zone", query: "favorites=1" }, list[1]]);
  assert.equal(upsertPreset(list, { name: "Neu", query: "favorites=1" }).length, 3);
});

test("kaputter Speicher verliert nur die kaputten Einträge", () => {
  const good = { name: "Zone", query: "search=zone" };
  assert.deepEqual(parsePresets(JSON.stringify([null, 1, { name: "x" }, good])), [good]);
  for (const raw of [null, "", "{", "{}", "null"]) assert.deepEqual(parsePresets(raw), []);
  const many = Array.from({ length: 30 }, (_, i) => ({ name: `S${i}`, query: "search=zone" }));
  assert.equal(parsePresets(JSON.stringify(many)).length, MAX_PRESETS);
});
