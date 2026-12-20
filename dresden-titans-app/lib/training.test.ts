import { test } from "node:test";
import assert from "node:assert/strict";
import { visiblePlaylistWhere } from "./playlist-access";
import { mergeOrder } from "./playlist-order";
import { parseTeam } from "../features/profile/profile";
import { createPlaylistSchema, createPracticePlanSchema, idSchema, updatePlaylistSchema, updatePracticePlanSchema } from "./validations/training";

test("IDs: keine Prisma-Filter, nichts Leeres", () => {
  assert.equal(idSchema.safeParse({ not: "" }).success, false);
  assert.equal(idSchema.safeParse("").success, false);
});

test("fremde Felder kommen nicht bis zur Datenbank", () => {
  const plan = createPracticePlanSchema.parse({ title: " U12a ", authorId: "fremd", items: { create: [] } });
  assert.deepEqual(plan, { title: "U12a" });
});

test("leere Felder werden gelöscht, fehlende bleiben unverändert", () => {
  const plan = updatePracticePlanSchema.parse({ team: "  ", date: "" });
  assert.deepEqual(plan, { team: null, date: null });
});

test("Datum aus dem Datumsfeld, sonst nichts", () => {
  assert.equal(updatePracticePlanSchema.parse({ date: "2026-12-24" }).date?.toISOString(), "2026-12-24T00:00:00.000Z");
  assert.equal(updatePracticePlanSchema.safeParse({ date: "2026-02-30" }).success, false);
});

test("Dauer einer Übung: ganze Minuten von 1 bis 240", () => {
  const isValid = (duration: unknown) => updatePracticePlanSchema.safeParse({ items: [{ duration }] }).success;
  for (const bad of [0, -5, 1.5, 241, NaN, "10"]) assert.equal(isValid(bad), false, String(bad));
  assert.equal(isValid(10), true);
});

test("Playlist braucht Titel und bekannte Sichtbarkeit", () => {
  assert.equal(createPlaylistSchema.safeParse({ title: "  ", visibility: "PRIVATE" }).success, false);
  assert.equal(createPlaylistSchema.safeParse({ title: "Warm-up", visibility: "ALLE" }).success, false);
});

test("Team-Playlists nur mit eigenem Team", () => {
  assert.equal(JSON.stringify(visiblePlaylistWhere({ id: "u1", team: null })).includes("TEAM"), false);
  assert.deepEqual(visiblePlaylistWhere({ id: "u1", team: "U12" }).OR?.[2], { visibility: "TEAM", author: { team: "U12" } });
  assert.deepEqual([parseTeam("U12"), parseTeam(""), parseTeam("x"), parseTeam(undefined)], ["U12", null, null, null]);
});

test("Playlist bearbeiten: kein leerer Titel, Sichtbarkeit nur über die eigene Action", () => {
  assert.equal(updatePlaylistSchema.safeParse({ title: " " }).success, false);
  assert.deepEqual(updatePlaylistSchema.parse({ title: " Neu ", description: "", visibility: "TEAM", authorId: "fremd" }), {
    title: "Neu",
    description: null,
  });
});

test("Sortieren: Unsichtbares behält seinen Platz, Fremdes und Doppeltes fällt weg", () => {
  assert.deepEqual(mergeOrder(["a", "b", "c"], ["c", "a", "b"]), ["c", "a", "b"]);
  assert.deepEqual(mergeOrder(["a", "versteckt", "b"], ["b", "a"]), ["b", "versteckt", "a"]);
  assert.deepEqual(mergeOrder(["a", "b"], ["b", "fremd", "b", "a"]), ["b", "a"]);
});

test("Startzeit: nur echte Uhrzeiten", () => {
  const isValid = (startTime: string) => updatePracticePlanSchema.safeParse({ startTime }).success;
  for (const bad of ["", "24:00", "9:00", "18:60", "18:00:00"]) assert.equal(isValid(bad), false, bad);
  assert.equal(isValid("07:30"), true);
});
