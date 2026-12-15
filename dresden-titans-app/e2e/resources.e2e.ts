// Browser-Ablauf für Fortbildungen gegen die Testumgebung, nie gegen die echte App. Start: siehe .claude/rules/tests.md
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

/** Der Testlogin ist bis zur Hydration gesperrt. „networkidle“ tritt im Build nie ein: Next lädt tote Menülinks vor. */
const hydrated = (page: Page) => page.locator('[aria-label="Testuser"]:enabled').waitFor();

before(async () => {
  const page = await fetch(`${url}/sign-in`, { headers: { cookie: "as=" } }).catch(() => null);
  assert.ok(page, `Auf ${url} läuft nichts. Erst den Server „test“ starten.`);
  assert.match(await page.text(), /aria-label="Testuser"/, `Auf ${url} läuft nicht die Testumgebung.`);
  browser = await chromium.launch({ channel: "chrome" });
});
after(() => browser?.close());

test("Fortbildungen: anlegen, ändern, als gesehen markieren (je User), löschen", async () => {
  const admin = await openAs("admin");
  const coach = await openAs("coach");
  const jugend = await openAs("jugend");
  const title = `Fortbildung Test ${Date.now()}`;
  const changed = `${title} geändert`;
  admin.on("dialog", (dialog) => dialog.accept()); // „wirklich löschen?“

  try {
    // Admin legt an
    await admin.goto("/masterclasses");
    await admin.getByRole("button", { name: "Hinzufügen" }).click();
    const dialog = admin.getByRole("dialog");
    await dialog.getByLabel("Titel").fill(title);
    await dialog.getByLabel(/^Adresse/).fill("https://example.com/fortbildung");
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await admin.getByRole("link", { name: title, exact: true }).waitFor();

    // Admin ändert
    await admin.getByRole("button", { name: `${title} bearbeiten` }).click();
    await admin.getByRole("dialog").getByLabel("Titel").fill(changed);
    await admin.getByRole("dialog").getByRole("button", { name: "Speichern" }).click();
    await admin.getByRole("link", { name: changed, exact: true }).waitFor();

    // Coach sieht keine Pflegeknöpfe und markiert als gesehen
    await coach.goto("/masterclasses");
    await coach.getByRole("link", { name: changed, exact: true }).waitFor();
    assert.equal(await coach.getByRole("button", { name: "Hinzufügen" }).count(), 0);
    assert.equal(await coach.getByRole("button", { name: /bearbeiten|löschen/ }).count(), 0);
    await coach.getByRole("link", { name: changed, exact: true }).click();
    await coach.waitForURL("**/masterclasses/*");
    assert.equal(await coach.getByRole("button", { name: /bearbeiten|löschen/ }).count(), 0);
    await coach.getByRole("button", { name: "Als gesehen markieren" }).click();
    await coach.getByRole("button", { name: "Gesehen, zurücknehmen" }).waitFor();
    await coach.waitForTimeout(1000); // bis der neue Stand vom Server da ist
    assert.equal(await coach.evaluate(() => document.activeElement?.textContent), "Gesehen, zurücknehmen", "Fokus bleibt auf dem Knopf");
    await coach.reload();
    await coach.getByRole("button", { name: "Gesehen, zurücknehmen" }).waitFor();
    const detailUrl = coach.url();

    // Jugendcoach: für ihn nicht gesehen
    await jugend.goto(detailUrl);
    await jugend.getByRole("button", { name: "Als gesehen markieren" }).waitFor();

    // Falsche Adresse: eine Fortbildung gibt es nicht unter /resources
    assert.equal((await coach.goto(detailUrl.replace("/masterclasses/", "/resources/")))?.status(), 404);

    // Admin löscht
    await admin.goto("/masterclasses");
    await admin.getByRole("button", { name: `${changed} löschen` }).click();
    await admin.getByRole("link", { name: changed, exact: true }).waitFor({ state: "detached" });
  } finally {
    await Promise.all([admin.context().close(), coach.context().close(), jugend.context().close()]);
  }
});

test("Filter: Weitertippen und schnelle Klicks gehen bei langsamem Server nicht verloren", async () => {
  const coach = await openAs("coach");
  try {
    await coach.goto("/resources");
    await hydrated(coach);
    await coach.route("**/resources?*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });
    const search = coach.getByRole("searchbox", { name: "Suche", exact: true });
    await search.pressSequentially("tr");
    await coach.waitForTimeout(600); // die erste Suche ist abgeschickt, die Antwort fehlt noch
    await search.pressSequentially("ai");
    await coach.getByRole("link", { name: "Tools", exact: true }).click();
    await coach.getByRole("link", { name: "Vereinskonzept", exact: true }).click();
    await coach.waitForURL((address) => {
      const params = address.searchParams;
      return params.get("search") === "trai" && params.get("kind") === "TOOL" && params.get("category") === "CLUB";
    });
    assert.equal(await search.inputValue(), "trai");
  } finally {
    await coach.context().close();
  }
});

test("Fokus bleibt bei den Treffern, wenn die Karte verschwindet", async () => {
  const admin = await openAs("admin");
  const title = `Fokus ${Date.now()}`;
  const focusInHits = () => admin.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Treffer", null, { timeout: 10_000 });
  admin.on("dialog", (dialog) => void dialog.accept());
  try {
    await admin.goto("/resources");
    await hydrated(admin);
    await admin.getByRole("button", { name: "Hinzufügen" }).click();
    const dialog = admin.getByRole("dialog");
    await dialog.getByLabel("Titel").fill(title);
    await dialog.getByLabel(/^Adresse/).fill("https://example.com/x");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    // Andere Art: Die Karte wandert in einen anderen Abschnitt
    await admin.getByRole("button", { name: `${title} bearbeiten` }).press("Enter");
    await dialog.locator("select[name=kind]").selectOption("PAPER");
    await dialog.getByRole("button", { name: "Speichern" }).press("Enter");
    await focusInHits();

    await admin.getByRole("button", { name: `${title} löschen` }).press("Enter");
    await admin.getByRole("link", { name: title }).waitFor({ state: "detached" });
    await focusInHits();
  } finally {
    await admin.context().close();
  }
});

// Verbraucht 2 der 5 erlaubten Uploads je Minute und User: Beim dritten Lauf in einer Minute greift die Bremse.
test("PDF-Upload: Speichern legt den Eintrag an, Abbrechen während des Uploads nicht", async () => {
  const admin = await openAs("admin");
  const stamp = Date.now();
  let uploads = 0;
  try {
    // R2 gibt es in der Testumgebung nicht, der Browser bekommt die Antwort von hier
    await admin.route("https://*.r2.invalid/**", (route) => {
      uploads++;
      setTimeout(() => route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" } }).catch(() => {}), 1000);
    });
    await admin.goto("/resources");
    await hydrated(admin);

    const submitPdf = async (title: string) => {
      await admin.getByRole("button", { name: "Hinzufügen" }).click();
      const dialog = admin.getByRole("dialog");
      await dialog.getByLabel("Titel").fill(title);
      await dialog.getByLabel("PDF hochladen").check();
      await dialog.getByLabel(/^PDF-Datei/).setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
      const upload = admin.waitForRequest((request) => request.method() === "PUT");
      await dialog.getByRole("button", { name: "Speichern" }).click();
      await upload;
      return dialog;
    };

    const dialog = await submitPdf(`Abgebrochen ${stamp}`);
    await dialog.getByRole("button", { name: "Abbrechen" }).click();
    await admin.waitForTimeout(2500); // länger als der Upload

    await submitPdf(`PDF ${stamp}`);
    const link = admin.getByRole("link", { name: `PDF ${stamp}` });
    await link.waitFor();
    assert.match((await link.getAttribute("href")) ?? "", /^https:\/\/dateien\.invalid\/documents\/.+\.pdf$/);
    assert.equal(uploads, 2);

    await admin.reload();
    await link.waitFor();
    assert.equal(await admin.getByRole("link", { name: `Abgebrochen ${stamp}` }).count(), 0);
  } finally {
    await admin.context().close();
  }
});
