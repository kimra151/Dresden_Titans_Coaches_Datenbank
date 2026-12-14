import { test } from "node:test";
import assert from "node:assert/strict";
import type { Drill } from "./types/drill";
import { checkDrillForm, drillToForm, EMPTY_DRILL_FORM, type DrillForm } from "./drill-form";
import { MAX_VIDEO_MB, posterFileError, videoFileError } from "./validations/drill";

const valid: DrillForm = {
  ...EMPTY_DRILL_FORM,
  title: "  Euro Step  ",
  category: "FINISHING",
  level: "JBBL",
  duration: "12",
  players: "4 bis 12",
  objective: "Abschluss unter Kontakt",
  keyPoints: ["", " Augen zum Korb "],
};

test("leeres Formular meldet genau die Pflichtfelder", () => {
  assert.deepEqual(
    Object.keys(checkDrillForm(EMPTY_DRILL_FORM).errors).sort(),
    ["category", "duration", "keyPoints", "level", "objective", "players", "title"]
  );
});

test("leere Zeilen fallen weg, Texte werden gekürzt", () => {
  const { data, errors } = checkDrillForm({
    ...valid,
    execution: ["Anlauf", "  ", "Abschluss"],
    mistakes: [{ error: "", fix: " " }, { error: "Zu früh", fix: "" }, { error: "Kopf unten", fix: " Blick hoch " }],
  });
  assert.deepEqual(errors, {});
  assert.equal(data?.title, "Euro Step");
  assert.equal(data?.duration, 12);
  assert.equal(data?.constraints, null);
  assert.deepEqual(data?.execution, ["Anlauf", "Abschluss"]);
  assert.deepEqual(data?.keyPoints, ["Augen zum Korb"]);
  assert.deepEqual(data?.mistakes, [{ error: "Zu früh", fix: null }, { error: "Kopf unten", fix: "Blick hoch" }]);
});

test("Korrektur ohne Fehler und krumme Dauer werden abgelehnt", () => {
  assert.ok(checkDrillForm({ ...valid, mistakes: [{ error: " ", fix: "Blick hoch" }] }).errors.mistakes);
  for (const duration of ["0", "241", "7.5", "abc"]) assert.ok(checkDrillForm({ ...valid, duration }).errors.duration, duration);
});

test("nur abspielbare Videos bis zur Obergrenze", () => {
  const limit = MAX_VIDEO_MB * 1024 * 1024;
  assert.equal(videoFileError({ type: "video/mp4", size: limit }, MAX_VIDEO_MB), null);
  assert.ok(videoFileError({ type: "video/mp4", size: limit + 1 }, MAX_VIDEO_MB));
  assert.ok(videoFileError({ type: "video/mp4", size: 0 }, MAX_VIDEO_MB));
  assert.ok(videoFileError({ type: "video/mp4", size: undefined as unknown as number }, MAX_VIDEO_MB));
  assert.ok(videoFileError({ type: "video/x-matroska", size: 5 }, MAX_VIDEO_MB));
  assert.ok(videoFileError({ type: "text/html", size: 5 }, MAX_VIDEO_MB));
  assert.ok(videoFileError({ type: "video/mp4", size: 2 * 1024 * 1024 }, 1), "eigenes Limit");
});

test("Vorschaubild nur als kleines JPEG", () => {
  assert.equal(posterFileError({ type: "image/jpeg", size: 200_000 }), null);
  assert.ok(posterFileError({ type: "image/svg+xml", size: 200_000 }));
  assert.ok(posterFileError({ type: "image/jpeg", size: 0 }));
  assert.ok(posterFileError({ type: "image/jpeg", size: 3 * 1024 * 1024 }));
});

test("gespeicherter Drill kommt unverändert durch das Formular", () => {
  const full = { ...valid, execution: ["Anlauf"], mistakes: [{ error: "Zu früh", fix: "" }], constraints: "Ein Dribbling" };
  for (const form of [valid, full]) {
    const { data } = checkDrillForm(form);
    assert.deepEqual(checkDrillForm(drillToForm(data as unknown as Drill)).data, data);
  }
});
