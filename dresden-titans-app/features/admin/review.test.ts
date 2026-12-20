import { test } from "node:test";
import assert from "node:assert/strict";
import { DrillStatus } from "@prisma/client";
import { decisionMailText, fillTemplate, reviewColumnOf, reviewNoteSchema, reviewSchema } from "./review";

const decision = { drillId: "d1", seenStatus: "PENDING", status: "APPROVED", comment: "" };
const isValid = (changes: object) => reviewSchema.safeParse({ ...decision, ...changes }).success;

test("jeder Status außer Entwurf hat eine Spalte", () => {
  const missing = Object.values(DrillStatus).filter((status) => !reviewColumnOf(status));
  assert.deepEqual(missing, ["DRAFT"]);
});

test("Ablehnen und Änderungen anfordern nur mit Kommentar", () => {
  assert.ok(isValid({}));
  for (const status of ["REJECTED", "REVISION_REQUESTED"]) {
    assert.ok(isValid({ status, comment: "Ton fehlt" }));
    assert.ok(!isValid({ status }));
    assert.ok(!isValid({ status, comment: "  \n " }));
  }
});

test("Übernehmen und Zurücklegen nur vor der Entscheidung", () => {
  assert.ok(isValid({ status: "IN_REVIEW" }));
  assert.ok(isValid({ seenStatus: "IN_REVIEW", status: "PENDING" }));
  assert.ok(!isValid({ seenStatus: "APPROVED", status: "IN_REVIEW" }));
  assert.ok(!isValid({ seenStatus: "REVISION_REQUESTED", status: "PENDING" }));
});

test("ungültige Eingaben werden abgelehnt", () => {
  assert.ok(!isValid({ status: "DRAFT" }));
  assert.ok(!isValid({ seenStatus: "DRAFT" }));
  assert.ok(!isValid({ seenStatus: "APPROVED" })); // ändert nichts
  assert.ok(!isValid({ drillId: { not: "" } }));
  assert.ok(!isValid({ comment: "x".repeat(2001) }));
  assert.ok(!reviewNoteSchema.safeParse({ drillId: "d1", text: "  " }).success);
});

test("Vorlage: Werte werden wörtlich und nur einmal eingesetzt", () => {
  const values = { name: "Kim", title: "{{comment}} $& 1", comment: "Ton" };
  assert.equal(
    fillTemplate("Hallo {{name}}, '{{ title }}': {{comment}} {{unbekannt}}", values),
    "Hallo Kim, '{{comment}} $& 1': Ton {{unbekannt}}",
  );
});

test("Mail: Rückmeldung und Link kommen immer an, aber nur einmal", () => {
  const values = { name: "Kim", title: "Euro Step", comment: "Ton fehlt", link: "https://example.com/profile" };
  assert.equal(
    decisionMailText("'{{title}}' ist frei!", values),
    "'Euro Step' ist frei!\n\nRückmeldung: Ton fehlt\n\nhttps://example.com/profile",
  );
  assert.equal(decisionMailText("{{ comment }}: {{link}}", values), "Ton fehlt: https://example.com/profile");
  assert.equal(decisionMailText("Hallo {{name}}", { ...values, comment: "", link: "" }), "Hallo Kim");
});
