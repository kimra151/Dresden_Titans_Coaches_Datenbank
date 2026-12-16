// Epic 7, Phase 3a: Navigation am Handy und Tablet, nur gegen die Testumgebung. Start: siehe .claude/rules/tests.md
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright-core";

const port = process.env.TEST_PORT ?? "3100";
const url = `http://localhost:${port}`;
let browser: Browser;
const pageErrors: string[] = [];

async function openAs(user: string, width = 390, height = 844): Promise<Page> {
  const context = await browser.newContext({
    baseURL: url,
    locale: "de-DE",
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await context.addCookies([{ name: "as", value: user, url }]);
  const page = await context.newPage();
  // Die Entwickler-Anzeige von Next liegt unten links über „Start“, im Produktions-Build gibt es sie nicht.
  // Fehler, die sie sonst meldet, lassen den Test deshalb hier scheitern.
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript(() =>
    document.addEventListener("DOMContentLoaded", () =>
      document.head.insertAdjacentHTML("beforeend", "<style>nextjs-portal{display:none}</style>"),
    ),
  );
  page.setDefaultTimeout(30_000); // der erste Aufruf einer Seite kompiliert sie
  return page;
}

async function visit(page: Page, path: string) {
  await page.goto(path);
  // Der Testlogin ist bis zur Hydration gesperrt und am Handy ausgeblendet
  await page
    .locator('[aria-label="Testuser"]:enabled')
    .first()
    .waitFor({ state: "attached" });
}

const bottomNav = (page: Page) =>
  page.getByRole("navigation", { name: "Hauptnavigation" });
const more = (page: Page) => page.getByRole("dialog", { name: "Mehr" });

before(async () => {
  const page = await fetch(`${url}/sign-in`, {
    headers: { cookie: "as=" },
  }).catch(() => null);
  assert.ok(page, `Auf ${url} läuft nichts. Erst den Server „test“ starten.`);
  assert.match(
    await page.text(),
    /aria-label="Testuser"/,
    `Auf ${url} läuft nicht die Testumgebung.`,
  );
  browser = await chromium.launch({ channel: "chrome" });
});
after(() => browser?.close());
afterEach(() => assert.deepEqual(pageErrors.splice(0), []));

test("Handy: Jeder Bereich ist über Leiste und „Mehr“ erreichbar", async () => {
  const page = await openAs("admin");
  await visit(page, "/");
  for (const [name, path] of [
    ["Drills", "/drills"],
    ["Pläne", "/practice-plans"],
    ["Playlists", "/playlists"],
    ["Start", "/"],
  ]) {
    const link = bottomNav(page).getByRole("link", { name, exact: true });
    await link.click();
    await page.waitForURL(`${url}${path}`);
    assert.equal(await link.getAttribute("aria-current"), "page", name);
  }
  for (const [name, path] of [
    ["Profil", "/profile"],
    ["Resources", "/resources"],
    ["Fortbildungen", "/masterclasses"],
    ["Verwaltung", "/admin"],
  ]) {
    await bottomNav(page).getByRole("button", { name: "Mehr" }).click();
    await more(page).getByRole("link", { name, exact: true }).click();
    await page.waitForURL(`${url}${path}`);
    await more(page).waitFor({ state: "hidden" });
  }
  for (const path of [
    "/admin/content",
    "/admin/reviews",
    "/admin/users",
    "/admin/analytics",
    "/admin/settings",
  ]) {
    await visit(page, "/admin");
    await page.locator(`main a[href="${path}"]`).first().click();
    await page.waitForURL(`${url}${path}`);
  }
  await page.context().close();
});

test("Handy: „Mehr“ zeigt Coaches keine Verwaltung und meldet ab", async () => {
  const page = await openAs("coach");
  await visit(page, "/");
  const button = bottomNav(page).getByRole("button", { name: "Mehr" });
  await button.click();
  await more(page).getByRole("link", { name: "Profil" }).waitFor();
  assert.equal(
    await more(page).getByRole("link", { name: "Verwaltung" }).count(),
    0,
  );
  await page.keyboard.press("Escape");
  await more(page).waitFor({ state: "hidden" });
  assert.equal(
    await button.evaluate((el) => el === document.activeElement),
    true,
    "Der Fokus kehrt zu „Mehr“ zurück",
  );
  await button.click();
  await more(page).getByRole("button", { name: "Abmelden" }).click();
  await page.waitForURL("**/sign-in");
  assert.equal(await bottomNav(page).count(), 0, "Login-Seiten ohne Leiste");
  await page.context().close();
});

test("Handy: Einreichen nur mit Recht, Suche und Zurück in der Top-Bar", async () => {
  const youth = await openAs("jugend");
  await visit(youth, "/");
  const coach = await openAs("coach");
  await visit(coach, "/");
  const submit = (page: Page) =>
    page.getByRole("button", { name: "Drill einreichen" });
  await submit(coach).waitFor();
  assert.equal(await submit(youth).count(), 0);

  await coach.getByRole("button", { name: "Suche öffnen" }).click();
  await coach.getByRole("searchbox", { name: "Drills suchen" }).fill("Pass");
  await coach.keyboard.press("Enter");
  await coach.waitForURL("**/drills?search=Pass");
  assert.equal(
    await coach.getByRole("button", { name: "Suche öffnen" }).count(),
    0,
    "Auf der Drill-Seite steht das Suchfeld direkt darunter",
  );

  await visit(coach, "/practice-plans/tp1");
  await coach.getByRole("link", { name: "Zurück zu Trainingspläne", exact: true }).click();
  await coach.waitForURL(`${url}/practice-plans`);
  await youth.context().close();
  await coach.context().close();
});

test("Handy: Jeder Tab merkt sich seine Scrollposition", async () => {
  const page = await openAs("coach");
  await visit(page, "/drills");
  await page.locator('main a[href^="/drills/d"]').first().waitFor();
  await page.waitForFunction(
    () => document.documentElement.scrollHeight > innerHeight + 400,
  );
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForFunction(() => scrollY === 400);
  await page.waitForTimeout(200);

  const tab = (name: string) =>
    bottomNav(page).getByRole("link", { name, exact: true });
  await tab("Pläne").click();
  await page.waitForURL(`${url}/practice-plans`);
  await page.waitForFunction(() => scrollY === 0); // erster Besuch beginnt oben
  await tab("Drills").click();
  await page.waitForURL(`${url}/drills`);
  await page.waitForFunction(() => Math.abs(scrollY - 400) < 2);

  await tab("Drills").click(); // aktiver Tab führt nach oben
  await page.waitForFunction(() => scrollY === 0);
  await page.context().close();
});

test("Tablet hoch: Leiste links statt unten", async () => {
  const page = await openAs("admin", 768, 1024);
  await visit(page, "/");
  assert.equal(await bottomNav(page).isVisible(), false);
  const rail = page.getByRole("navigation", { name: "Hauptmenü" });
  for (const [name, path] of [
    ["Drills", "/drills"],
    ["Resources", "/resources"],
    ["Coaches", "/admin/users"],
    ["Start", "/"],
  ]) {
    await rail.getByRole("link", { name, exact: true }).click();
    await page.waitForURL(`${url}${path}`);
  }
  await page.context().close();
});

test("Tablet quer: Menü ist anfangs eingeklappt, die Wahl des Nutzers gilt", async () => {
  const page = await openAs("coach", 1024, 768);
  await visit(page, "/");
  const menu = page.getByRole("complementary", { name: "Menü" });
  const width = async () => Math.round((await menu.boundingBox())!.width);
  await page.waitForTimeout(500);
  assert.equal(await width(), 80);
  await page.getByRole("button", { name: "Menü einklappen" }).click();
  await page.waitForTimeout(500);
  assert.equal(await width(), 260);
  await page.context().close();
});

test("Öffnen eines Drills und die Suche verschieben die Seite nicht", async () => {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await openAs("coach", width, height);
    await visit(page, "/drills");
    const links = page.locator('main a[href^="/drills/d"]');
    await links.first().waitFor();
    await page.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 500);
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForFunction(() => scrollY === 500);
    // Ein ganz sichtbarer Link, sonst scrollt schon Playwright
    const index = await links.evaluateAll((all) =>
      all.findIndex((el) => {
        const box = el.getBoundingClientRect();
        return box.height > 0 && box.top > 100 && box.bottom < innerHeight - 100;
      }),
    );
    assert.ok(index >= 0);
    const id = (await links.nth(index).getAttribute("href"))!.slice("/drills/d".length);
    await links.nth(index).click();
    // Der richtige Drill, nicht „Drill nicht gefunden“
    await page.locator("dialog[open]").getByRole("heading", { name: `Testdrill ${id}`, exact: true }).waitFor({ timeout: 10_000 });
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => scrollY), 500, `Dialog bei ${width}`);
    await page.context().close();
  }

  const desktop = await openAs("admin", 1440, 900);
  await visit(desktop, "/drills");
  await desktop.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 600);
  await desktop.evaluate(() => window.scrollTo(0, 600));
  await desktop.waitForFunction(() => scrollY === 600);
  await desktop.keyboard.press("Control+k");
  await desktop.keyboard.type("Pass");
  await desktop.waitForTimeout(400);
  assert.equal(await desktop.evaluate(() => scrollY), 600, "Tippen in der Kopfzeile");
  await desktop.context().close();

  const phone = await openAs("coach");
  await visit(phone, "/"); // lang und mit Suchsymbol; der Plan ist im Ablauf zu kurz
  await phone.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 300);
  await phone.evaluate(() => window.scrollTo(0, 300));
  await phone.waitForFunction(() => scrollY === 300);
  await phone.getByRole("button", { name: "Suche öffnen" }).click();
  await phone.waitForTimeout(400);
  assert.equal(await phone.evaluate(() => scrollY), 300, "Suche am Handy");

  // Die Bibliothek hat kein Suchsymbol oben, das Kürzel führt in ihr eigenes Feld
  await visit(phone, "/drills");
  await phone.locator('main input[type="search"]').waitFor();
  await phone.keyboard.press("Control+k");
  assert.ok(await phone.evaluate(() => document.activeElement?.matches('main input[type="search"]')), "Kürzel in der Bibliothek");
  await phone.context().close();
});

test("Handy: Nach einem Filter beginnt der Tab oben", async () => {
  const page = await openAs("coach", 390, 796);
  await visit(page, "/drills");
  // Die Liste ist unter md kurz, gefiltert bleiben bei dieser Höhe nur rund 80 px zum Scrollen
  for (const [path, y] of [["/drills", 600], ["/drills?category=SHOOTING", 50]] as const) {
    if (path !== "/drills") await visit(page, path);
    await page.locator('main a[href^="/drills/d"]').first().waitFor();
    await page.waitForFunction((min) => document.documentElement.scrollHeight > innerHeight + min, y);
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(300);
  }
  await bottomNav(page).getByRole("link", { name: "Pläne", exact: true }).click();
  await page.waitForURL(`${url}/practice-plans`);
  await bottomNav(page).getByRole("link", { name: "Drills", exact: true }).click();
  await page.waitForURL(`${url}/drills`);
  await page.locator('main a[href^="/drills/d"]').first().waitFor();
  await page.waitForTimeout(1000);
  assert.equal(await page.evaluate(() => scrollY), 0);
  await page.context().close();
});

test("Handy quer: Der aktive Bereich ist in der Leiste zu sehen", async () => {
  const page = await openAs("admin", 844, 390);
  await visit(page, "/admin");
  await page.waitForFunction(() => {
    const box = document.querySelector('aside[aria-label="Menü"] nav [aria-current]')?.getBoundingClientRect();
    return box && box.top >= 0 && box.bottom <= innerHeight;
  }, undefined, { timeout: 5000 });
  await page.context().close();
});
