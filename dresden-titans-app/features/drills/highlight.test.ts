import { test } from "node:test";
import assert from "node:assert/strict";
import { findSnippet, highlightTerms, splitHighlight } from "./highlight";
import { mergeRecentSearch } from "./recent-searches";

/** Treffer in eckigen Klammern */
const mark = (text: string, terms: string[]) =>
  splitHighlight(text, terms).map((part, i) => (i % 2 ? `[${part}]` : part)).join("");

test("markiert Wortteile und Wortstämme mit Umlaut", () => {
  const terms = highlightTerms([{ word: "würfe", stems: ["wurf"] }]);
  assert.equal(mark("Würfe und Sprungwurf", terms), "[Würfe] und Sprung[wurf]");
  assert.equal(mark("Freiwürfe", highlightTerms([{ word: "wurf", stems: ["wurf"] }])), "Frei[würf]e");
  assert.equal(mark("Zone", terms), "Zone");
});

test("Füllwörter und einzelne Ziffern werden nicht markiert", () => {
  const terms = highlightTerms([{ word: "der", stems: [] }, { word: "ecke", stems: ["eck"] }]);
  assert.equal(mark("Korbleger aus der Ecke", terms), "Korbleger aus der [Ecke]");
  assert.deepEqual(highlightTerms([{ word: "der", stems: [] }]), ["der"]);
  assert.equal(mark("10 Pässe, 1-gegen-1", highlightTerms([{ word: "1-gegen-1", stems: ["-1", "1"] }])), "10 Pässe, [1-gegen-1]");
});

test("Sonderzeichen der Suche sind kein Muster", () => {
  assert.equal(mark("100% (x.y)", ["(x.y)"]), "100% [(x.y)]");
  assert.equal(mark("abc", [".*"]), "abc");
});

test("Textstelle nur, wenn der Titel den Treffer nicht zeigt", () => {
  assert.equal(findSnippet("Wurf", ["Wurf üben"], ["wurf"]), undefined);
  assert.equal(findSnippet("Zone", [null, "Passen", "Guter Wurf"], ["wurf"]), "Guter Wurf");
  const snippet = findSnippet("Zone", [`${"Wort ".repeat(30)}Wurf danach`], ["wurf"]);
  assert.ok(snippet?.startsWith("… Wort") && snippet.endsWith("Wurf danach") && snippet.length < 70, snippet);
});

test("Verlauf: neuester zuerst, ohne Doppelte und halbe Wörter, höchstens fünf", () => {
  assert.deepEqual(mergeRecentSearch(["Korb", "zone"], " Korbleger "), ["Korbleger", "zone"]);
  assert.deepEqual(mergeRecentSearch(["a1", "Zone"], "zone"), ["zone", "a1"]);
  assert.deepEqual(mergeRecentSearch(["zone"], "x"), ["zone"]);
  assert.equal(mergeRecentSearch(["11", "22", "33", "44", "55"], "66").length, 5);
});
