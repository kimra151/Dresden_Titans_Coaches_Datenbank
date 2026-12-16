// Browser-Abläufe gegen die Testumgebung, nie gegen die echte App. Start: siehe .claude/rules/tests.md
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright-core";

const port = process.env.TEST_PORT ?? "3100";
const url = `http://localhost:${port}`;

let browser: Browser;

/** Öffnet ein eigenes Browserfenster. Nur die Testumgebung liest das Cookie „as“ als Login. */
async function openAs(user: string): Promise<Page> {
  const context = await browser.newContext({ baseURL: url, locale: "de-DE" });
  await context.addCookies([{ name: "as", value: user, url }]);
  const page = await context.newPage();
  page.setDefaultTimeout(30_000); // der erste Aufruf einer Seite kompiliert sie
  return page;
}

before(async () => {
  // Ohne diese Attrappe im Hintergrund wäre es die echte App mit echten Daten
  const page = await fetch(`${url}/sign-in`, { headers: { cookie: "as=" } }).catch(() => null);
  assert.ok(page, `Auf ${url} läuft nichts. Erst den Server „test“ starten.`);
  assert.match(await page.text(), /aria-label="Testuser"/, `Auf ${url} läuft nicht die Testumgebung.`);
  browser = await chromium.launch({ channel: "chrome" });
});
after(() => browser?.close());

// Login über die Attrappe, proxy.ts und echtes Clerk sind hier nicht dabei
const ACCESS = [
  { user: "admin", admin: 200, profile: 200 },
  { user: "headcoach", admin: 404, profile: 200 },
  { user: "coach", admin: 404, profile: 200 },
  { user: "jugend", admin: 404, profile: 200 },
  { user: "neu", admin: 404, profile: 200 }, // wird beim ersten Login angelegt
  { user: "gesperrt", admin: 404, profile: 404 },
  { user: "", admin: 404, profile: 404 },
];

for (const { user, admin, profile } of ACCESS) {
  test(`Zugriff als ${user || "abgemeldet"}`, async () => {
    const page = await openAs(user);
    for (const [path, expected] of [["/admin", admin], ["/admin/reviews", admin], ["/admin/users", admin], ["/admin/analytics", admin], ["/admin/settings", admin], ["/profile", profile]] as const) {
      assert.equal((await page.goto(path))?.status(), expected, path);
    }
    assert.equal((await page.request.get("/admin/analytics/export")).status(), admin === 200 ? 200 : 403, "CSV-Export");
    await page.context().close();
  });
}

test("An- und Abmelden wechselt den Zugriff", async () => {
  const page = await openAs("");
  await page.goto("/sign-in");
  await page.getByLabel("Testuser").first().selectOption("admin");
  await page.waitForURL(`${url}/`);
  assert.equal((await page.goto("/admin"))?.status(), 200);
  await page.getByLabel("Testuser").first().selectOption("");
  await page.waitForURL("**/sign-in");
  assert.equal((await page.goto("/admin"))?.status(), 404);
  await page.context().close();
});

test("Review: Ablehnen braucht einen Kommentar, Freigeben macht den Drill sichtbar", async () => {
  const admin = await openAs("admin");
  await admin.goto("/admin/reviews");
  // Erster Drill der Warteschlange, damit ein zweiter Lauf ohne Neustart nicht am ersten scheitert
  const link = admin.getByRole("region", { name: "Warteschlange" }).locator('a[href^="/admin/reviews/"]').first();
  const id = (await link.getAttribute("href"))!.split("/").pop()!;

  // Juri ist nie Autor, darf ihn also vorher nicht sehen
  const viewer = await openAs("jugend");
  const title = (await link.innerText()).trim();
  const heading = viewer.getByRole("heading", { name: title, exact: true });
  await viewer.goto(`/drills/${id}`, { waitUntil: "networkidle" });
  assert.equal(await heading.count(), 0, `${title} ist vor der Freigabe sichtbar`);

  await link.click();
  await admin.waitForURL(`**/admin/reviews/${id}`);
  await admin.getByRole("button", { name: "Ablehnen" }).click();
  await admin.locator("#comment-error").filter({ hasText: /\S/ }).waitFor();
  assert.ok(admin.url().endsWith(id), "Ohne Kommentar darf die Entscheidung nicht durchgehen");

  await admin.getByRole("button", { name: "Freigeben" }).click();
  await admin.waitForURL(`${url}/admin/reviews`);

  await viewer.goto(`/drills/${id}`);
  await heading.first().waitFor();
  await admin.context().close();
  await viewer.context().close();
});

test("Review: Änderungen anfordern, überarbeiten, erneut einreichen", async () => {
  const admin = await openAs("admin");
  await admin.goto("/admin/reviews");
  // Einen Drill von Kim nehmen, denn überarbeiten darf nur der Autor
  const card = admin.getByRole("region", { name: "Warteschlange" }).getByRole("listitem").filter({ hasText: "Kim Coach" }).first();
  const link = card.locator('a[href^="/admin/reviews/"]');
  const id = (await link.getAttribute("href"))!.split("/").pop()!;
  const title = (await link.innerText()).trim();

  await link.click();
  await admin.waitForURL(`**/admin/reviews/${id}`);
  const feedback = `Bitte den Ton prüfen ${Date.now()}`;
  await admin.getByLabel("Kommentar an den Coach").fill(feedback);
  await admin.getByRole("button", { name: "Änderungen anfordern" }).click();
  await admin.waitForURL(`${url}/admin/reviews`);
  await admin.goto("/profile");
  await admin.getByLabel("Neue Einreichung").first().waitFor();

  const coach = await openAs("coach");
  await coach.goto("/profile");
  await coach.getByText(feedback).first().waitFor();
  assert.equal(await coach.getByLabel("Neue Einreichung").count(), 0, "Diese Mail bekommen nur Admins");
  await coach.getByRole("button", { name: `${title} überarbeiten`, exact: true }).click();
  const dialog = coach.getByRole("dialog");
  const resubmit = dialog.getByRole("button", { name: "Erneut einreichen" });
  while (!(await resubmit.isVisible())) {
    const before = await dialog.textContent();
    await dialog.getByRole("button", { name: "Weiter", exact: true }).click();
    await coach.waitForFunction((text) => document.querySelector("dialog[open]")?.textContent !== text, before);
  }
  await coach.waitForTimeout(1000); // der Knopf ignoriert Doppelklicks auf „Weiter“
  await resubmit.click();
  await dialog.getByRole("button", { name: "Fertig", exact: true }).waitFor(); // erst nach dem Speichern

  await admin.goto(`/admin/reviews/${id}`);
  await admin.getByText("Noch prüft ihn niemand.").waitFor();
  await admin.getByText(feedback).first().waitFor();
  await admin.context().close();
  await coach.context().close();
});

test("System-Einstellungen: Wartung sperrt Coaches, Ankündigung und Kategorien wirken", async () => {
  const admin = await openAs("admin");
  const coach = await openAs("coach");
  const announcement = `Hallenwechsel ${Date.now()}`;
  const save = async () => {
    await admin.getByRole("button", { name: "Speichern" }).click();
    await admin.getByRole("status").filter({ hasText: "Gespeichert." }).waitFor();
  };
  try {
    await admin.goto("/admin/settings");
    await admin.getByLabel("Ankündigung anzeigen").check();
    await admin.getByLabel("Text", { exact: true }).fill(announcement);
    await admin.getByLabel("Wartungsmodus einschalten").check();
    await admin.getByLabel("Defense", { exact: true }).uncheck();
    await admin.getByText("Beim Speichern werden alle Coaches sofort ausgesperrt.").waitFor();
    await coach.goto("/profile");
    const oldTab = await admin.context().newPage();
    await oldTab.goto("/admin/settings");
    await save();

    // Ein Tab mit altem Stand darf die Wartung nicht unbemerkt zurücknehmen
    await oldTab.getByRole("button", { name: "Speichern" }).click();
    await oldTab.getByRole("status").filter({ hasText: "inzwischen geändert" }).waitFor();
    await oldTab.close();

    // Offener Tab: Die Action sagt, warum nichts gespeichert wird
    await coach.locator("section", { has: coach.locator("#notifications-heading") }).getByRole("checkbox").first().click();
    await coach.getByRole("alert").filter({ hasText: "Wartung" }).waitFor();

    await coach.goto("/drills");
    await coach.getByRole("heading", { name: "Wartungsarbeiten" }).waitFor();
    await coach.getByText(announcement).waitFor();
    assert.equal(await coach.getByRole("link", { name: "Zu den Einstellungen" }).count(), 0);

    await admin.goto("/drills");
    await admin.getByText("Der Wartungsmodus ist an").waitFor();
    await admin.getByRole("link", { name: "Zu den Einstellungen" }).click();
    await admin.waitForURL("**/admin/settings");

    await admin.getByLabel("Wartungsmodus einschalten").uncheck();
    await save();

    await coach.goto("/drills");
    await coach.getByRole("complementary", { name: "Ankündigung" }).getByText(announcement).waitFor();
    await coach.getByRole("group", { name: "Kategorie" }).first().waitFor();
    assert.equal(await coach.getByRole("group", { name: "Kategorie" }).first().getByRole("button", { name: /^Defense/ }).count(), 0);
  } finally {
    await admin.goto("/admin/settings");
    await admin.getByLabel("Wartungsmodus einschalten").uncheck();
    await admin.getByLabel("Ankündigung anzeigen").uncheck();
    await admin.getByLabel("Text", { exact: true }).fill("");
    await admin.getByLabel("Defense", { exact: true }).check();
    await save();
    await admin.context().close();
    await coach.context().close();
  }
});

test("Trainingsplan: Ablauf ist nur zum Lesen, ein neuer Titel bleibt beim Umschalten ungespeichert erhalten", async () => {
  const coach = await openAs("coach");
  try {
    await coach.goto("/practice-plans/tp1", { waitUntil: "networkidle" });
    const main = coach.locator("main");
    await main.getByRole("heading", { level: 1, name: "Training U14" }).waitFor();
    await main.getByRole("heading", { level: 2, name: "Aufwärmen" }).waitFor();
    await main.getByText("10 Minuten").first().waitFor();
    assert.equal(await main.locator("input:visible, textarea:visible, select:visible").count(), 0, "Sichtbare Eingabefelder im Ablauf");

    await main.getByRole("button", { name: "Bearbeiten", exact: true }).click();
    await main.getByText("Eckdaten").click(); // bei Plänen mit Übungen eingeklappt
    await main.getByLabel("Titel", { exact: true }).fill("Neuer Titel");
    await main.getByRole("button", { name: "Ablauf", exact: true }).click();
    await main.getByRole("heading", { level: 1, name: "Neuer Titel" }).waitFor();
    assert.equal(await main.getByRole("status").innerText(), "Nicht gespeichert");
  } finally {
    await coach.context().close(); // ohne Speichern, die Testdaten bleiben unverändert
  }
});
