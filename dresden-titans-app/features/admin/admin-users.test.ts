import { test } from "node:test";
import assert from "node:assert/strict";
import { UserStatus } from "@prisma/client";
import { inviteSchema, USER_STATUS_LABELS, userEditSchema, usersHref, usersUrlSchema } from "./admin-users";

const parseHref = (href: string) => usersUrlSchema.parse(Object.fromEntries(new URL(href, "http://x").searchParams));

test("Adresse: Links kommen heil zurück, Unsinn fällt weg", () => {
  const href = "/admin/users?search=kim&role=COACH&team=none&status=BANNED&page=2";
  assert.equal(usersHref(parseHref(href)), href);
  const nonsense = { page: "0", role: "CHEF", team: "U99", status: ["ACTIVE"], search: ["a", "b"] };
  assert.equal(usersHref(usersUrlSchema.parse(nonsense)), "/admin/users");
});

test("kein Status aus der Datenbank fehlt", () => {
  for (const status of Object.values(UserStatus)) {
    assert.ok(USER_STATUS_LABELS[status]);
    assert.equal(usersUrlSchema.parse({ status }).status, status);
  }
});

test("Bearbeiten: nur bekannte Rollen und Teams, fremde Felder fallen weg", () => {
  const edit = { id: "u1", role: "COACH", team: "" };
  assert.deepEqual(userEditSchema.parse({ ...edit, status: "BANNED" }), edit);
  assert.ok(!userEditSchema.safeParse({ ...edit, role: "admin" }).success);
  assert.ok(!userEditSchema.safeParse({ ...edit, team: "U99" }).success);
  assert.ok(!userEditSchema.safeParse({ ...edit, id: { not: "" } }).success);
});

test("Einladung: Adresse wird bereinigt und geprüft", () => {
  const invite = { email: " Kim@Example.com ", role: "COACH", team: "U14" };
  assert.equal(inviteSchema.parse(invite).email, "kim@example.com");
  assert.ok(!inviteSchema.safeParse({ ...invite, email: "kim@" }).success);
  assert.ok(!inviteSchema.safeParse({ ...invite, role: "" }).success);
});
