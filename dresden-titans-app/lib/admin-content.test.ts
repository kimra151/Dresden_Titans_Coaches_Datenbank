import { test } from "node:test";
import assert from "node:assert/strict";
import { DrillStatus } from "@prisma/client";
import {
  CONTENT_PER_PAGE,
  contentHref,
  contentUrlSchema,
  DRILL_STATUSES,
  drillEditSchema,
  sortHref,
  statusChangeSchema,
} from "./admin-content";

const parseHref = (href: string) =>
  contentUrlSchema.parse(Object.fromEntries(new URL(href, "http://x").searchParams));

test("kein Status aus der Datenbank fehlt", () => {
  assert.deepEqual([...DRILL_STATUSES].sort(), Object.values(DrillStatus).sort());
});

test("Adresse: Links kommen heil zurück, auch mit Seite", () => {
  const href = "/admin/content?trash=1&search=wurf&status=PENDING&category=DEFENSE&level=ALL&sort=views&order=asc&page=3";
  assert.equal(contentHref(parseHref(href)), href);
  assert.equal(contentHref(contentUrlSchema.parse({})), "/admin/content");
});

test("Adresse: Unsinn fällt auf den Standard zurück", () => {
  const nonsense = { page: "-1", status: "FOO", category: ["DEFENSE"], sort: "authorId", order: "x", trash: "true" };
  assert.equal(contentHref(contentUrlSchema.parse(nonsense)), "/admin/content");
});

test("Sortieren: übliche Richtung, dann umgekehrt, immer ab Seite 1", () => {
  const start = contentUrlSchema.parse({ page: "4" });
  assert.equal(sortHref(start, "views"), "/admin/content?sort=views");
  assert.equal(sortHref(parseHref("/admin/content?sort=views"), "views"), "/admin/content?sort=views&order=asc");
  assert.equal(sortHref(start, "date"), "/admin/content?order=asc");
});

test("Status ändern: Ablehnen und Überarbeitung nur mit Kommentar", () => {
  const isValid = (changes: object) => statusChangeSchema.safeParse({ ids: ["d1"], ...changes }).success;
  assert.ok(isValid({ status: "APPROVED" }));
  assert.ok(isValid({ status: "REJECTED", comment: "Ton fehlt" }));
  assert.ok(!isValid({ status: "REJECTED", comment: " \n" }));
  assert.ok(!isValid({ status: "REVISION_REQUESTED" }));
  assert.ok(!isValid({ status: "FOO" }));
  assert.ok(!isValid({ status: "APPROVED", ids: [] }));
  assert.ok(!isValid({ status: "APPROVED", ids: { not: "" } }));
  assert.ok(!isValid({ status: "APPROVED", ids: Array(CONTENT_PER_PAGE + 1).fill("d1") }));
});

test("Bearbeiten: gleiche Regeln wie beim Einreichen, fremde Felder fallen weg", () => {
  const edit = { id: "d1", title: " Zone 2-3 ", category: "DEFENSE", level: "ALL" };
  assert.deepEqual(drillEditSchema.parse({ ...edit, views: 999 }), { ...edit, title: "Zone 2-3" });
  assert.ok(!drillEditSchema.safeParse({ ...edit, title: "ab" }).success);
  assert.ok(!drillEditSchema.safeParse({ ...edit, category: "FOO" }).success);
});
