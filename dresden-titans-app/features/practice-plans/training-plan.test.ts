import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, addMinutes, calendarWeek, monthDays, parseDay, planItemText, startOfMonth, upcomingPlans, weekDays, withTimes } from "./training-plan";

test("Woche: Montag bis Sonntag, auch über Monat, Jahr und Zeitumstellung", () => {
  assert.deepEqual([weekDays("2026-12-13")[0], weekDays("2026-12-13")[6]], ["2026-12-07", "2026-12-13"]);
  assert.deepEqual([weekDays("2027-01-01")[0], weekDays("2027-01-01")[6]], ["2026-12-28", "2027-01-03"]);
  assert.equal(addDays("2026-03-28", 2), "2026-03-30");
});

test("Monat: ganze Wochen, verschieben springt nicht über kurze Monate", () => {
  const december = monthDays("2026-12-13");
  assert.deepEqual([december[0], december.at(-1), december.length], ["2026-11-30", "2027-01-03", 35]);
  assert.equal(monthDays("2027-02-10").length, 28);
  assert.equal(startOfMonth("2026-01-31", 1), "2026-02-01");
  assert.equal(startOfMonth("2026-01-31", -1), "2025-12-01");
});

test("Kalenderwoche nach ISO", () => {
  assert.deepEqual(["2026-01-01", "2026-12-13", "2027-01-01", "2027-01-04"].map(calendarWeek), [1, 50, 53, 1]);
});

test("Tag aus der Adresse: Unsinn wird verworfen", () => {
  assert.equal(parseDay("2026-12-24"), "2026-12-24");
  for (const bad of ["2026-02-30", "2026-13-01", "9999-12-31", "heute", "", undefined, ["2026-12-24"]]) {
    assert.equal(parseDay(bad), null, String(bad));
  }
});

test("Zeitachse ab der Startzeit, auch über Mitternacht", () => {
  assert.deepEqual(withTimes([{ duration: 15 }, { duration: 50 }], "17:30"), [
    { duration: 15, from: "17:30", to: "17:45" },
    { duration: 50, from: "17:45", to: "18:35" },
  ]);
  assert.equal(addMinutes("23:50", 20), "00:10");
});

test("Texte einer Übung: eigene vor denen des Drills", () => {
  const drill = { title: "Layup", objective: "Abschluss", execution: ["A", "B"], keyPoints: [] };
  const empty = { customTitle: "alt", customSetup: null, customCues: null };
  assert.deepEqual(planItemText({ ...empty, drill }), { title: "Layup", setup: "A\nB", cues: "Abschluss" });
  assert.deepEqual(planItemText({ ...empty, customSetup: "", drill }).setup, "");
  assert.deepEqual(planItemText({ ...empty, drill: null }), { title: "alt", setup: "", cues: "" });
});

test("Nächste Einheiten: ab heute, nach Tag und Uhrzeit, ohne Vorlagen", () => {
  const plan = (id: string, date: string | null, startTime = "18:00") => ({ id, date, startTime });
  const plans = [plan("spät", "2027-01-02"), plan("gestern", "2026-12-14"), plan("vorlage", null), plan("abends", "2026-12-15"), plan("früh", "2026-12-15", "09:30")];
  assert.deepEqual(upcomingPlans(plans, "2026-12-15").map(({ id }) => id), ["früh", "abends", "spät"]);
});
