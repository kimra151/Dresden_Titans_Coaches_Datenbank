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
    for (const [path, expected] of [["/admin", admin], ["/admin/reviews", admin], ["/admin/users", admin], ["/profile", profile]] as const) {
      assert.equal((await page.goto(path))?.status(), expected, path);
    }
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
