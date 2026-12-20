import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cardTarget,
  embedUrl,
  pdfFileError,
  resourceSchema,
  resourcesHref,
  resourceUrlSchema,
} from "./resources";

const valid = {
  kind: "VIDEO",
  category: "TACTICS",
  title: "Pick and Roll",
  url: "https://example.com/v",
};

test("embedUrl: YouTube in allen Formen über youtube-nocookie", () => {
  const embed = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ";
  for (const url of [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5s",
    "https://youtube.com/watch?v=dQw4w9WgXcQ",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?si=abc",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ",
  ]) {
    assert.equal(embedUrl(url), embed, url);
  }
});

test("embedUrl: Vimeo, auch nicht gelistet", () => {
  assert.equal(
    embedUrl("https://vimeo.com/12345678"),
    "https://player.vimeo.com/video/12345678",
  );
  assert.equal(
    embedUrl("https://vimeo.com/12345678/abcdef0123"),
    "https://player.vimeo.com/video/12345678?h=abcdef0123",
  );
});

test("embedUrl: fremde Hosts, falsche Schemata und kaputte Adressen ergeben null", () => {
  for (const url of [
    "https://youtube.com.evil.de/watch?v=dQw4w9WgXcQ",
    "https://evil.de/https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com.evil.de/shorts/dQw4w9WgXcQ",
    "https://notyoutu.be/dQw4w9WgXcQ",
    "https://vimeo.com.evil.de/12345678",
    "https://www.youtube.com/watch?v=zu_kurz",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
    "http://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)",
    "kein link",
    "",
  ]) {
    assert.equal(embedUrl(url), null, url);
  }
  assert.equal(embedUrl(null), null);
});

test("Formular: gültige Eingabe, leere Felder werden null, Dauer aus Text", () => {
  const { data } = resourceSchema.safeParse({
    ...valid,
    title: "  Pick and Roll  ",
    description: "  ",
    source: "",
    duration: " 45 ",
  });
  assert.deepEqual(data, {
    ...valid,
    title: "Pick and Roll",
    description: null,
    source: null,
    duration: 45,
  });
  assert.equal(resourceSchema.parse({ ...valid, duration: "" }).duration, null);
  assert.equal(resourceSchema.parse({ ...valid, duration: 90 }).duration, 90);
});

test("Formular: nur https-Adressen, nur Bücher dürfen ohne Adresse bleiben", () => {
  for (const url of [
    "javascript:alert(1)",
    "http://example.com",
    "data:text/html,x",
    "example.com",
    "ftp://example.com",
    "https:example.com/a",
    "https:/example.com",
    " ",
  ]) {
    assert.ok(!resourceSchema.safeParse({ ...valid, url }).success, url);
  }
  assert.ok(
    !resourceSchema.safeParse({
      ...valid,
      url: `https://example.com/${"a".repeat(2000)}`,
    }).success,
  );
  assert.ok(!resourceSchema.safeParse({ ...valid, url: undefined }).success);
  assert.ok(
    !resourceSchema.safeParse({ ...valid, kind: "CLINIC", url: "" }).success,
  );
  assert.equal(
    resourceSchema.parse({ ...valid, kind: "BOOK", url: "" }).url,
    null,
  );
});

test("Formular: Längen, Dauer und Auswahl", () => {
  const bad = (patch: object) =>
    resourceSchema.safeParse({ ...valid, ...patch });
  assert.ok(!bad({ title: "ab" }).success);
  assert.ok(!bad({ title: "a".repeat(121) }).success);
  assert.ok(!bad({ description: "a".repeat(1001) }).success);
  assert.ok(!bad({ source: "a".repeat(121) }).success);
  for (const duration of [0, 601, 1.5, "abc", -3, NaN])
    assert.ok(!bad({ duration }).success, String(duration));
  assert.ok(!bad({ kind: "ANDERES" }).success);
  assert.ok(!bad({ category: undefined }).success);
  assert.match(bad({ duration: 0 }).error!.issues[0].message, /Minuten/);
});

test("Adressfilter: kaputte Werte fallen weg", () => {
  assert.deepEqual(resourceUrlSchema.parse({}), {
    search: "",
    unseen: false,
  });
  assert.deepEqual(
    resourceUrlSchema.parse({
      search: "  Pick ",
      kind: "BOOK",
      category: "MENTAL",
      unseen: "1",
    }),
    {
      search: "Pick",
      kind: "BOOK",
      category: "MENTAL",
      unseen: true,
    },
  );
  // CLINIC ist hier kein Filter, und Listen aus doppelten Parametern sind kein Text
  const broken = resourceUrlSchema.parse({
    search: ["a", "b"],
    kind: "CLINIC",
    category: "X",
    unseen: "ja",
  });
  assert.deepEqual([broken.search, broken.kind, broken.category, broken.unseen], ["", undefined, undefined, false]);
  assert.equal(
    resourceUrlSchema.parse({ search: "a".repeat(300) }).search.length,
    100,
  );
});

test("resourcesHref lässt Standardwerte weg", () => {
  assert.equal(resourcesHref("resources", {}), "/resources");
  assert.equal(
    resourcesHref("masterclasses", { unseen: true, search: "pick & roll" }),
    "/masterclasses?search=pick+%26+roll&unseen=1",
  );
  assert.equal(
    resourcesHref("resources", { kind: "VIDEO", category: "CLUB" }),
    "/resources?kind=VIDEO&category=CLUB",
  );
});

test("Karte: Fortbildungen und einbettbare Videos zur Detailseite, sonst zum Link", () => {
  const video = {
    id: "a",
    kind: "VIDEO" as const,
    url: "https://youtu.be/dQw4w9WgXcQ",
  };
  assert.deepEqual(cardTarget(video), { type: "detail", href: "/resources/a" });
  assert.deepEqual(
    cardTarget({ id: "b", kind: "CLINIC", url: "https://example.com" }),
    { type: "detail", href: "/masterclasses/b" },
  );
  assert.deepEqual(
    cardTarget({ id: "c", kind: "VIDEO", url: "https://example.com/v" }),
    { type: "external", href: "https://example.com/v" },
  );
  assert.equal(cardTarget({ id: "d", kind: "BOOK", url: null }), null);
});

test("PDF: Typ und Größe", () => {
  assert.equal(pdfFileError({ type: "application/pdf", size: 1000 }), null);
  assert.ok(pdfFileError({ type: "video/mp4", size: 1000 }));
  assert.ok(
    pdfFileError({ type: "application/pdf", size: 20 * 1024 * 1024 + 1 }),
  );
  assert.ok(pdfFileError({ type: "application/pdf", size: 0 }));
});
