#!/usr/bin/env node
// Prüft Dateigrößen unter src/ in beide Richtungen:
//  - zu groß:   > WARN Zeilen (Warnung), > MAX Zeilen (Fehler)
//  - zu fein:   kleine Dateien (< TINY Zeilen), die laut Git-Historie fast
//               immer zusammen mit einer Nachbardatei geändert werden
//               -> Kandidaten zum Zusammenlegen
//
//   node .claude/scripts/file-size-report.mjs            Bericht
//   node .claude/scripts/file-size-report.mjs --strict   Exit 1 bei NEUEN Dateien > MAX (bestehende stehen in der Ausnahmeliste)
//   node .claude/scripts/file-size-report.mjs --baseline Ausnahmeliste neu schreiben (nur nach dem Aufteilen!)
// Ordner und Ausnahmen kommen aus .claude/domains.json ("pruefen", "ignorieren").
//
// Token-Schätzung: ~10 Tokens pro Codezeile (Faustwert für TS/TSX).

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude/domains.json"), "utf8"));
const BASELINE_FILE = path.join(ROOT, ".claude/size-baseline.json");
const WARN = 400;
const MAX = 800;
const TINY = 40;
const COCHANGE = 0.8;       // Anteil gemeinsamer Commits
const MIN_COMMITS = 5;      // erst ab so vielen Commits bewerten
const TOKENS_PER_LINE = 10;
const CODE = /\.(ts|tsx|js|jsx|mts)$/;
const SKIP = /(\.test\.|\.spec\.|\.e2e\.|\.d\.ts$|\/generated\/)/;
// Kleine Dateien mit eigener Rolle (Next.js-Konventionen, Typen, Index) nie als "zu fein" melden
const NATURAL_SMALL = /(\/|^)(contract|index|types|constants|styles|page|layout|loading|default|error|not-found|route|manifest)\.(ts|tsx)$/;
const ignored = (f) => (CFG.ignorieren ?? []).some((i) => (i.endsWith("/") ? f.startsWith(i) : f === i));

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  if (fs.statSync(dir).isFile()) return CODE.test(dir) ? [dir] : [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (["node_modules", ".next", ".git"].includes(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : CODE.test(e.name) ? [p] : [];
  });
}

const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const files = CFG.pruefen.flatMap((r) => walk(path.join(ROOT, r))).map(rel).filter((f) => !SKIP.test(f) && !ignored(f)).sort();
const lines = Object.fromEntries(
  files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").filter((l) => l.trim()).length])
);

// --- zu groß ---
const big = files.filter((f) => lines[f] > WARN).sort((a, b) => lines[b] - lines[a]);

// --- zu fein: Co-Change aus Git ---
let commits = [];
try {
  const log = execSync(`git log --name-only --pretty=format:__C__ -n 2000 -- ${CFG.pruefen.join(" ")}`, {
    cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024,
  });
  commits = log.split("__C__").map((c) => new Set(c.split("\n").map((s) => s.trim()).filter(Boolean)));
} catch { /* kein Git -> nur Größenprüfung */ }

const touched = {};
for (const c of commits) for (const f of c) touched[f] = (touched[f] ?? 0) + 1;

const merge = [];
const seen = new Set();
for (const f of files) {
  if (lines[f] >= TINY || NATURAL_SMALL.test(f) || (touched[f] ?? 0) < MIN_COMMITS) continue;
  const dir = path.posix.dirname(f);
  for (const g of files) {
    if (g === f || path.posix.dirname(g) !== dir) continue;
    let both = 0;
    for (const c of commits) if (c.has(f) && c.has(g)) both++;
    const share = both / touched[f];
    const key = [f, g].sort().join('|');
    if (share >= COCHANGE && !seen.has(key)) { seen.add(key); merge.push({ f, g, share, lf: lines[f], lg: lines[g] }); }
  }
}

// --- Ausgabe ---
const tok = (n) => `~${(n * TOKENS_PER_LINE / 1000).toFixed(1)}k Tokens`;
console.log(`Dateien: ${files.length} | Median: ${[...Object.values(lines)].sort((a, b) => a - b)[Math.floor(files.length / 2)] ?? 0} Zeilen\n`);

if (big.length) {
  console.log(`Zu groß (> ${WARN} Zeilen; > ${MAX} = Fehler):`);
  for (const f of big) console.log(`  ${lines[f] > MAX ? "FEHLER " : "warn   "} ${String(lines[f]).padStart(5)} Z. ${tok(lines[f]).padEnd(16)} ${f}`);
  console.log("  -> Nach Verantwortung trennen (Logik als .ts in den Feature-Ordner, Teilkomponenten nach components/, Datenzugriff nach actions/), nicht nach Zeilenzahl.\n");
}
if (merge.length) {
  console.log(`Zu fein (< ${TINY} Zeilen, ändert sich in >= ${COCHANGE * 100}% der Commits mit Nachbardatei):`);
  for (const m of merge) console.log(`  ${m.f} (${m.lf} Z.) + ${m.g} (${m.lg} Z.)  ${(m.share * 100).toFixed(0)}% gemeinsam`);
  console.log("  -> Zusammenlegen prüfen: Jede zusätzliche Datei pro Änderung senkt die Agenten-Erfolgsquote.\n");
}
if (!big.length && !merge.length) console.log("Keine Auffälligkeiten.");
if (!commits.length) console.log("(Keine Git-Historie gefunden: Co-Change-Prüfung übersprungen.)");

// Ausnahmeliste: bestehende Großdateien blockieren den Check nicht, dürfen aber nicht wachsen
const baseline = fs.existsSync(BASELINE_FILE) ? JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8")) : {};
if (process.argv.includes("--baseline")) {
  const b = Object.fromEntries(files.filter((f) => lines[f] > MAX).map((f) => [f, lines[f]]));
  fs.writeFileSync(BASELINE_FILE, JSON.stringify(b, null, 1) + "\n");
  console.log(`Ausnahmeliste geschrieben: ${Object.keys(b).length} Dateien > ${MAX} Zeilen.`);
}
if (process.argv.includes("--strict")) {
  const bad = files.filter((f) => lines[f] > MAX && !(baseline[f] && lines[f] <= baseline[f]));
  if (bad.length) {
    console.error(`\nFEHLER: ${bad.length} Datei(en) über ${MAX} Zeilen (neu oder gewachsen):\n  ${bad.join("\n  ")}`);
    process.exit(1);
  }
}
