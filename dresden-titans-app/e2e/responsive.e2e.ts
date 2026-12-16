// Epic 7: misst jede Seite in allen Größen gegen die Testumgebung, nie gegen die echte App. Start: siehe .claude/rules/tests.md
// Mit SHOTS=<name> entstehen zusätzlich Bilder und Messwerte (messung.json) in docs/responsive/shots/<name>/.
// Hart geprüft wird nur, was schon gilt, bei axe alles außer Kontrast. Touch-Ziele und Konsole gelten seit Phase 3b auf den Kernseiten (STRICT),
// sonst werden sie wie der Kontrast nur gemessen und in der Phase scharf geschaltet, die sie behebt (docs/responsive/PROMPT.md, Abschnitt 6).
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright-core";

const port = process.env.TEST_PORT ?? "3100";
const url = `http://localhost:${port}`;
const shots = process.env.SHOTS;
if (shots && !/^[\w-]+$/.test(shots))
  throw new Error("SHOTS darf nur Buchstaben, Ziffern, _ und - enthalten.");
const shotDir = `docs/responsive/shots/${shots}`;

const SIZES = [
  [320, 640],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [2560, 1440],
] as const;
const AXE_WIDTHS = [390, 1440];

// Nummern aus .claude/testumgebung/seed.sql
const PAGES: Record<string, string[]> = {
  "": ["/sign-in", "/sign-up"],
  coach: [
    "/",
    "/drills",
    "/playlists",
    "/playlists/pl1",
    "/practice-plans",
    "/practice-plans/tp1",
    "/profile",
  ],
  admin: [
    "/",
    "/drills",
    "/drills/d1",
    "/playlists",
    "/playlists/new",
    "/practice-plans",
    "/practice-plans/new",
    "/resources",
    "/resources/r_vid1",
    "/masterclasses",
    "/masterclasses/c1",
    "/toolbox/plans",
    "/profile",
    "/admin",
    "/admin/content",
    "/admin/reviews",
    "/admin/reviews/d2",
    "/admin/users",
    "/admin/analytics",
    "/admin/settings",
  ],
};
const SWEEP = [
  "/drills",
  "/practice-plans",
  "/playlists",
  "/admin",
  "/admin/content",
  "/admin/reviews",
  "/admin/users",
];

// Bekannter Fehler: Die klebende Palette liegt unter 1280 px über dem Plan. Phase 3c behebt ihn und leert die Liste.
const KNOWN_COVERED = ["/toolbox/plans"];

// Öffnen sich erst nach einem Klick, ihr Inhalt fehlt sonst in jeder Messung
const DIALOGS: {
  name: string;
  user: string;
  path: string;
  inPage?: boolean; // öffnet kein <dialog>, sondern einen Teil der Seite
  open: (page: Page) => Promise<void>;
}[] = [
  {
    name: "Drill-Fenster",
    user: "coach",
    path: "/drills",
    open: (page) => page.locator('main a[href^="/drills/d"]').first().click(),
  },
  {
    name: "Filter",
    user: "coach",
    path: "/drills",
    open: (page) =>
      page.locator('[aria-controls="drill-filter-sheet"]').click(),
  },
  {
    name: "Einreichen",
    user: "coach",
    path: "/",
    open: (page) =>
      page
        .getByRole("button", { name: /einreichen/i })
        .first()
        .click(),
  },
  {
    name: "Drill-Auswahl",
    user: "coach",
    path: "/practice-plans/tp1",
    open: async (page) => {
      await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
      await page
        .getByRole("button", { name: /drills? hinzufügen|aus library/i })
        .first()
        .click();
    },
  },
  {
    name: "Plan-Editor",
    user: "coach",
    path: "/practice-plans/tp1",
    inPage: true,
    open: async (page) => {
      await page.getByRole("button", { name: "Bearbeiten", exact: true }).click();
      await page.getByText("Eckdaten").click();
      await page.getByRole("button", { name: /^Aufbau und Coaching Points von/ }).first().click();
    },
  },
  {
    name: "Playlist-Aktionen",
    user: "coach",
    path: "/playlists/pl1",
    open: (page) => page.getByRole("button", { name: "Weitere Aktionen" }).click(),
  },
];

// Ab Phase 3b hart geprüft: Touch-Ziele unter 1024 px und Konsolenfehler. Der Rest folgt in Phase 3c.
const STRICT = /^\/(drills|playlists|practice-plans|profile)(\/|$)/;

type Result = {
  user: string;
  path: string;
  size: string;
  [key: string]: unknown;
};
const results: Result[] = [];
let browser: Browser;

async function openPage(user: string, width: number, height: number) {
  const mobile = width < 1024;
  const context = await browser.newContext({
    baseURL: url,
    locale: "de-DE",
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  await context.addCookies([{ name: "as", value: user, url }]);
  // tsx setzt in Funktionen für evaluate() einen Helfer ein, den es im Browser nicht gibt
  await context.addInitScript("globalThis.__name = (fn) => fn");
  const page = await context.newPage();
  page.setDefaultTimeout(30_000); // der erste Aufruf einer Seite kompiliert sie
  return page;
}

async function visit(page: Page, path: string) {
  const response = await page.goto(path);
  assert.equal(
    response?.status(),
    200,
    `${path} liefert ${response?.status()}`,
  );
  // Der Testlogin ist bis zur Hydration gesperrt. Am Handy ist er ausgeblendet, es genügt der Eintrag im DOM.
  await page.locator('[aria-label="Testuser"]:enabled').first().waitFor({ state: "attached" });
  // Platzhalter weg und Inhalt da: Die Drill-Ansicht öffnet ihr <dialog> erst nach der Hydration
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return (
      !!main?.innerText.trim() &&
      ![...main.querySelectorAll(".animate-pulse")].some((el) =>
        el.checkVisibility(),
      )
    );
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150); // Einblendungen und Umbrüche nach der Hydration
}

async function overflow(page: Page, width: number) {
  const read = () =>
    page.evaluate(
      (w) => Math.max(0, document.documentElement.scrollWidth - w),
      width,
    );
  if (!(await read())) return 0;
  // Diagramme passen ihre Breite erst nach dem Umbruch an. Nur was bleibt, ist ein Fehler.
  await page.waitForTimeout(800);
  return read();
}

/** Läuft im Browser. Misst im offenen Dialog, sonst auf der ganzen Seite. */
function measure() {
  const root: Element = document.querySelector("dialog[open]") ?? document.body;
  const visible = (el: Element) => {
    const box = el.getBoundingClientRect();
    return (
      box.width > 1 &&
      box.height > 1 &&
      !el.closest("[inert]") &&
      el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    );
  };
  const nameOf = (el: Element) =>
    `${el.tagName.toLowerCase()} „${(el.getAttribute("aria-label") || el.textContent?.trim() || el.getAttribute("name") || "").replace(/\s+/g, " ").slice(0, 40)}“`;
  const all = [...root.querySelectorAll("*")].filter(
    (el) => !el.closest("svg") && visible(el),
  );

  const controls = all.filter(
    (el) =>
      el.matches(
        'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="slider"], [role="tab"]',
      ) && !el.matches(":disabled, [aria-label='Testuser']"),
  ); // die Nutzerauswahl gibt es nur in der Testumgebung
  const small: string[] = [];
  for (const el of controls) {
    // Links im Fließtext sind ausgenommen, wie in WCAG 2.5.8
    const block = el.closest("p");
    if (
      block &&
      getComputedStyle(el).display === "inline" &&
      block.textContent!.trim() !== el.textContent!.trim()
    )
      continue;
    el.scrollIntoView({
      block: "center",
      inline: "center",
      behavior: "instant",
    });
    const box = el.getBoundingClientRect();
    if (box.width >= 43.5 && box.height >= 43.5) continue;
    // Die Trefferfläche kann größer sein als das Element (Label, after:-inset). Darum 21 px um die Mitte abtasten.
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reachable = [
      [-21, 0],
      [21, 0],
      [0, -21],
      [0, 21],
    ].every(([dx, dy]) => {
      const hit = document.elementFromPoint(x + dx, y + dy);
      return (
        !!hit && (el.contains(hit) || hit.closest("label")?.control === el)
      );
    });
    if (!reachable)
      small.push(
        `${nameOf(el)} ${Math.round(box.width)}×${Math.round(box.height)}`,
      );
  }

  const texts = all.filter((el) =>
    [...el.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim(),
    ),
  );
  const fontSize = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
  const wide = all.filter(
    (el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0,
  );
  const overflowX = (el: Element) => getComputedStyle(el).overflowX;
  return {
    controls: controls.length,
    small,
    textUnder12: texts.filter((el) => fontSize(el) < 12).length,
    fieldsUnder16: controls
      .filter(
        (el) =>
          el.matches(
            "input:not([type=checkbox], [type=radio], [type=range], [type=file]), select, textarea",
          ) && fontSize(el) < 16,
      )
      .map(nameOf),
    // Text mit Auslassungspunkten ist Absicht und zählt getrennt
    clipped: wide
      .filter(
        (el) =>
          ["hidden", "clip"].includes(overflowX(el)) &&
          getComputedStyle(el).textOverflow !== "ellipsis",
      )
      .map(nameOf),
    ellipsis: wide.filter(
      (el) => getComputedStyle(el).textOverflow === "ellipsis",
    ).length,
    scrollsSideways: wide
      .filter((el) => ["auto", "scroll"].includes(overflowX(el)))
      .map(nameOf),
  };
}

/**
 * Läuft im Browser. Liegt am Seitenende etwas Fixiertes oder Klebendes über dem letzten Element, liefert es dessen Namen.
 * Absolut gesetzte Deko und gestreckte Kartenlinks zählen nicht, sie gehören zum Element.
 */
function coveredAtEnd() {
  const root =
    document.querySelector("main dialog[open]") ??
    document.querySelector("main")!;
  const floating = (el: Element | null) => {
    for (let e = el; e && e !== root; e = e.parentElement)
      if (["fixed", "sticky"].includes(getComputedStyle(e).position)) return e;
    return null;
  };
  window.scrollTo({
    top: document.documentElement.scrollHeight,
    behavior: "instant",
  });
  const bottom = (el: Element) => el.getBoundingClientRect().bottom;
  const last = [...root.querySelectorAll("*")]
    .filter((el) => {
      const box = el.getBoundingClientRect();
      return (
        !el.closest("svg") &&
        box.width > 1 &&
        box.height > 1 &&
        el.checkVisibility({
          visibilityProperty: true,
          opacityProperty: true,
        }) &&
        (el.matches("a, button, input, select, textarea, img, video, iframe") ||
          (!el.children.length && !!el.textContent?.trim())) &&
        !floating(el)
      );
    })
    .sort((a, b) => bottom(b) - bottom(a))[0];
  if (!last) return "nichts gefunden, die Seite ist leer";
  // Holt Elemente aus inneren Scrollbereichen ins Bild (Review-Board, Drill-Fenster)
  last.scrollIntoView({
    block: "nearest",
    inline: "center",
    behavior: "instant",
  });
  const box = last.getBoundingClientRect();
  const hit = document.elementFromPoint(
    box.left + box.width / 2,
    box.bottom - 2,
  );
  const name = `${last.tagName.toLowerCase()} „${last.textContent?.trim().slice(0, 40)}“`;
  if (!hit) return `${name}, nicht erreichbar`;
  if (last.contains(hit) || hit.contains(last)) return null;
  const over = hit.closest("nextjs-portal") ? null : floating(hit);
  return over && !over.contains(last)
    ? `${name}, darüber liegt ${over.tagName.toLowerCase()} „${over.textContent?.trim().slice(0, 30)}“`
    : null;
}

const axeSource = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

async function axe(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const runner = (
      globalThis as unknown as {
        axe: {
          run: (
            context: object,
            options: object,
          ) => Promise<{
            violations: { id: string; impact: string; nodes: unknown[] }[];
          }>;
        };
      }
    ).axe;
    const { violations } = await runner.run(
      { exclude: [["nextjs-portal"], ['[aria-label="Testuser"]']] },
      { resultTypes: ["violations"] },
    );
    return violations
      .filter((v) => ["critical", "serious"].includes(v.impact))
      .map((v) => `${v.id} (${v.impact}) ${v.nodes.length}×`);
  });
}

const slug = (text: string) =>
  text.replace(/[^\wäöüß-]+/gi, "_").replace(/^_+|_+$/g, "") || "start";

before(async () => {
  // Ohne diese Attrappe im Hintergrund wäre es die echte App mit echten Daten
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
  if (shots) mkdirSync(shotDir, { recursive: true });
});
after(async () => {
  await browser?.close();
  if (shots)
    writeFileSync(`${shotDir}/messung.json`, JSON.stringify(results, null, 1));
});

for (const [width, height] of SIZES) {
  const size = `${width}x${height}`;
  test(`Kein Überlauf, nichts verdeckt bei ${size}`, async () => {
    const problems: string[] = [];
    for (const [user, paths] of Object.entries(PAGES)) {
      const page = await openPage(user, width, height);
      let errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error")
          errors.push(message.text().slice(0, 200));
      });
      page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));
      for (const path of paths) {
        errors = [];
        try {
          await visit(page, path);
          if (shots)
            await page.screenshot({
              path: `${shotDir}/${size}_${user || "abgemeldet"}_${slug(path)}.png`,
              fullPage: true,
            });
          const tooWide = await overflow(page, width);
          if (tooWide) problems.push(`${user} ${path}: ${tooWide} px zu breit`);
          const covered = await page.evaluate(coveredAtEnd);
          if (covered && !KNOWN_COVERED.includes(path))
            problems.push(`${user} ${path}: verdeckt ${covered}`);
          const violations = AXE_WIDTHS.includes(width)
            ? await axe(page)
            : undefined;
          const newViolations = violations?.filter(
            (v) => !v.startsWith("color-contrast "),
          );
          if (newViolations?.length)
            problems.push(`${user} ${path}: axe ${newViolations.join(", ")}`);
          const measured = await page.evaluate(measure);
          if (STRICT.test(path)) {
            if (width < 1024 && measured.small.length)
              problems.push(`${user} ${path}: zu kleine Touch-Ziele ${measured.small.join(", ")}`);
            if (errors.length)
              problems.push(`${user} ${path}: Konsole ${errors.join(" | ")}`);
          }
          results.push({
            user,
            path,
            size,
            tooWide,
            covered,
            axe: violations,
            ...measured,
            errors,
          });
        } catch (error) {
          problems.push(
            `${user} ${path}: ${(error as Error).message.split("\n")[0]}`,
          );
        }
      }
      await page.context().close();
    }
    assert.deepEqual(problems, []);
  });
}

test("Manifest, Icons und Viewport", async () => {
  const page = await openPage("coach", 390, 844);
  await visit(page, "/");
  const head = await page.evaluate(() =>
    Object.fromEntries(
      [
        'link[rel="manifest"]',
        'link[rel="icon"]',
        'link[rel="apple-touch-icon"]',
        'meta[name="theme-color"]',
        'meta[name="viewport"]',
      ].map((selector) => {
        const el = document.querySelector(selector);
        return [
          selector,
          el && (el.getAttribute("href") ?? el.getAttribute("content")),
        ];
      }),
    ),
  );
  results.push({ user: "coach", path: "/ › Kopfdaten", size: "390x844", head });
  const viewport = head['meta[name="viewport"]'] ?? "";
  assert.match(viewport, /viewport-fit=cover/);
  assert.doesNotMatch(viewport, /user-scalable|maximum-scale/);
  const manifest = await page.request.get(head['link[rel="manifest"]']!);
  assert.equal(manifest.status(), 200);
  const { icons } = (await manifest.json()) as { icons: { src: string }[] };
  for (const src of [
    ...icons.map((icon) => icon.src),
    head['link[rel="apple-touch-icon"]']!,
  ]) {
    const icon = await page.request.get(src);
    assert.equal(icon.status(), 200, src);
    assert.equal(icon.headers()["content-type"], "image/png", src);
  }
  await page.context().close();
});

test("Unbekannte Adresse zeigt die eigene Seite mit Weg zurück", async () => {
  const page = await openPage("coach", 390, 844);
  const response = await page.goto("/gibt-es-nicht");
  assert.equal(response?.status(), 404);
  await page.getByRole("heading", { name: "Seite nicht gefunden" }).waitFor();
  await page.getByRole("link", { name: "Zur Startseite" }).click();
  await page.waitForURL(`${url}/`);
  await page.context().close();
});

test("Kein Überlauf zwischen 1024 und 2560 px", async () => {
  const page = await openPage("admin", 1024, 900);
  const problems: string[] = [];
  for (const path of SWEEP) {
    await visit(page, path);
    for (let width = 1024; width <= 2560; width += 100) {
      await page.setViewportSize({ width, height: 900 });
      const tooWide = await overflow(page, width);
      if (tooWide)
        problems.push(`${path} bei ${width} px: ${tooWide} px zu breit`);
    }
  }
  await page.context().close();
  assert.deepEqual(problems, []);
});

for (const { name, user, path, open, inPage } of DIALOGS) {
  test(`Dialog „${name}“ passt auf das Handy`, async () => {
    const page = await openPage(user, 390, 844);
    await visit(page, path);
    await open(page);
    if (!inPage) await page.locator("dialog[open]").waitFor();
    await page.waitForTimeout(400);
    if (shots)
      await page.screenshot({
        path: `${shotDir}/390x844_dialog_${slug(name)}.png`,
      });
    const tooWide = await page.evaluate(() => {
      const box = document.querySelector("dialog[open]") ?? document.documentElement;
      return Math.max(
        0,
        box.scrollWidth - box.clientWidth,
        box.getBoundingClientRect().right - innerWidth,
      );
    });
    const measured = await page.evaluate(measure);
    results.push({
      user,
      path: `${path} › ${name}`,
      size: "390x844",
      tooWide,
      ...measured,
    });
    await page.context().close();
    assert.equal(tooWide, 0);
    assert.deepEqual(measured.small, [], "Zu kleine Touch-Ziele");
  });
}
