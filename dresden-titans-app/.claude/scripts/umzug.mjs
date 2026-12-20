#!/usr/bin/env node
// Deterministischer Ordnerumbau: verschiebt Dateien laut Plan und schreibt ALLE Importe um.
// Der Agent plant und prüft; das mechanische Umschreiben macht dieses Skript (weniger Tokens, keine Tippfehler).
//
//   node .claude/scripts/umzug.mjs --gruppe resources --dry   zeigen, was passieren würde
//   node .claude/scripts/umzug.mjs --gruppe resources         ausführen (git mv + Importe + Doku-Pfade)
//   node .claude/scripts/umzug.mjs --pruefen                  alle internen Importe auflösbar?
//
// Plan: .claude/umzug-plan.json  { reihenfolge: [...], gruppen: { name: [[von, nach], ...] } }
// Umgeschrieben werden: import/export ... from, import(), require() in allen Code-Dateien;
// exakte Pfade in docs/, .claude/ (md/json), AGENTS.md, CLAUDE.md, eslint-suppressions.json, components.json.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const PLAN_FILE = path.join(ROOT, ".claude/umzug-plan.json");
const CODE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const EXTS = [".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs"];
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "dist", "out", "coverage"]);
const arg = (n) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : null);
const DRY = process.argv.includes("--dry");
const posix = (p) => p.split(path.sep).join("/");

function walk(dir, pred, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, pred, out);
    else if (pred(e.name)) out.push(posix(path.relative(ROOT, p)));
  }
  return out;
}
const codeFiles = () => walk(ROOT, (n) => CODE.test(n));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel)) && fs.statSync(path.join(ROOT, rel)).isFile();

// Specifier -> Datei (relativ zum Projekt), bezogen auf die Datei "from"
function resolveSpec(spec, from, fileExists = exists) {
  let base;
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith("./") || spec.startsWith("../") || spec === "." || spec === "..") base = posix(path.normalize(path.join(path.dirname(from), spec)));
  else return null;
  const candidates = [base, ...EXTS.map((x) => base + x), ...EXTS.map((x) => `${base}/index${x}`)];
  for (const c of candidates) if (fileExists(c)) return { file: c, viaIndex: c.startsWith(base + "/index"), withExt: c === base };
  return { file: null };
}
const IMPORT_RE = /(\b(?:import|export)\b[^'"`;]*?\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(['"])([^'"]+)\2/g;

function newSpec(oldSpec, res, fromNew, targetNew) {
  let t = targetNew;
  if (!res.withExt) t = res.viaIndex ? path.posix.dirname(t) : t.replace(/\.(ts|tsx|mts|js|jsx|mjs)$/, "");
  if (oldSpec.startsWith("@/")) return "@/" + t;
  let r = path.posix.relative(path.posix.dirname(fromNew), t);
  if (!r.startsWith(".")) r = "./" + r;
  return r;
}

// ---------- Prüfmodus ----------
if (process.argv.includes("--pruefen")) {
  const broken = [];
  for (const f of codeFiles()) {
    if (f.startsWith(".claude/")) continue; // Werkzeug-Code, kein Anwendungscode
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    for (const m of src.matchAll(IMPORT_RE)) {
      const spec = m[3];
      const res = resolveSpec(spec, f);
      if (res && !res.file) broken.push(`${f}: "${spec}"`);
    }
  }
  if (broken.length) { console.error(`Nicht auflösbare Importe (${broken.length}):\n  ${broken.join("\n  ")}`); process.exit(1); }
  console.log("Alle internen Importe sind auflösbar.");
  process.exit(0);
}

// ---------- Umzug ----------
const plan = JSON.parse(fs.readFileSync(PLAN_FILE, "utf8"));
const gruppe = arg("gruppe");
if (!gruppe || !plan.gruppen[gruppe]) {
  console.error(`Aufruf: --gruppe <name>. Gruppen in Reihenfolge: ${plan.reihenfolge.join(", ")}`);
  process.exit(2);
}
const warnungen = [];
const moves = new Map();
for (const [von, nach] of plan.gruppen[gruppe]) {
  if (!exists(von)) { if (exists(nach)) continue; warnungen.push(`fehlt (übersprungen): ${von}`); continue; }
  if (exists(nach)) { console.error(`Ziel existiert bereits: ${nach}`); process.exit(1); }
  moves.set(von, nach);
}
if (!moves.size) { console.log(`Gruppe "${gruppe}": nichts zu tun (bereits umgezogen?).`); process.exit(0); }

// Dateien in Quellordnern, die in KEINER Gruppe des Plans stehen (neu seit dem Plan)
const allPlanned = new Set(Object.values(plan.gruppen).flat().map(([von]) => von));
const srcDirs = new Set([...moves.keys()].map((f) => path.posix.dirname(f)));
for (const d of srcDirs) {
  if (d === "lib" || d === "components" || d === "app") continue;
  for (const f of walk(path.join(ROOT, d), () => true)) {
    if (path.posix.dirname(f) === d && !moves.has(f) && !allPlanned.has(f) && CODE.test(f)) warnungen.push(`nicht im Plan, bleibt liegen: ${f}`);
  }
}

// Importe in allen Code-Dateien neu berechnen (Auflösung gegen den ALTEN Stand)
const changes = new Map();
let importCount = 0;
for (const f of codeFiles()) {
  const fromNew = moves.get(f) ?? f;
  const src = fs.readFileSync(path.join(ROOT, f), "utf8");
  let n = 0;
  const out = src.replace(IMPORT_RE, (full, pre, q, spec) => {
    const res = resolveSpec(spec, f);
    if (!res || !res.file) return full;
    const targetNew = moves.get(res.file) ?? res.file;
    if (targetNew === res.file && fromNew === f) return full;
    const ns = newSpec(spec, res, fromNew, targetNew);
    if (ns === spec) return full;
    n++;
    return `${pre}${q}${ns}${q}`;
  });
  if (n || moves.has(f)) changes.set(f, { to: fromNew, content: out, n });
  importCount += n;
}

// Exakte Pfade in Doku und Konfiguration ersetzen (Dateien + komplett umgezogene Ordner)
const textFiles = [
  ...walk(path.join(ROOT, "docs"), (n) => n.endsWith(".md")),
  ...walk(path.join(ROOT, ".claude"), (n) => /\.(md|json)$/.test(n)).filter((f) => !/domain-map\.json$|umzug-plan\.json$|size-baseline\.json$/.test(f)),
  ...["AGENTS.md", "CLAUDE.md", "eslint-suppressions.json", "components.json"].filter(exists),
];
const pathPairs = [...moves.entries()];
const byDir = new Map();
for (const [von, nach] of moves) {
  const dv = path.posix.dirname(von) + "/", dn = path.posix.dirname(nach) + "/";
  if (!byDir.has(dv)) byDir.set(dv, new Set());
  byDir.get(dv).add(dn);
}
for (const [dv, dns] of byDir) {
  const restInDir = walk(path.join(ROOT, dv), () => true).filter((f) => !moves.has(f));
  if (dns.size === 1 && restInDir.length === 0 && !["lib/", "components/", "app/"].includes(dv)) pathPairs.push([dv, [...dns][0]]);
}
pathPairs.sort((a, b) => b[0].length - a[0].length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const textChanges = [];
for (const tf of textFiles) {
  let t = fs.readFileSync(path.join(ROOT, tf), "utf8"), n = 0;
  for (const [von, nach] of pathPairs) {
    const re = new RegExp(`(?<![\\w./@-])${esc(von)}${von.endsWith("/") ? "" : "(?![\\w-])"}`, "g");
    t = t.replace(re, () => { n++; return nach; });
  }
  if (n) textChanges.push([tf, t, n]);
}

// ---------- Ausgabe / Ausführen ----------
console.log(`Gruppe "${gruppe}": ${moves.size} Dateien verschieben, ${importCount} Importe in ${[...changes.values()].filter((c) => c.n).length} Dateien anpassen, ${textChanges.reduce((a, x) => a + x[2], 0)} Pfade in ${textChanges.length} Doku-/Konfig-Dateien.`);
if (warnungen.length) console.log(`Warnungen:\n  ${warnungen.join("\n  ")}`);
if (DRY) {
  for (const [von, nach] of moves) console.log(`  ${von} -> ${nach}`);
  process.exit(0);
}
const isGit = (() => { try { execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { stdio: "ignore" }); return true; } catch { return false; } })();
for (const [von, nach] of moves) {
  fs.mkdirSync(path.dirname(path.join(ROOT, nach)), { recursive: true });
  if (isGit) execFileSync("git", ["mv", von, nach], { stdio: "ignore" });
  else fs.renameSync(path.join(ROOT, von), path.join(ROOT, nach));
}
for (const [, c] of changes) fs.writeFileSync(path.join(ROOT, c.to), c.content);
for (const [tf, t] of textChanges) fs.writeFileSync(path.join(ROOT, tf), t);
// leere Quellordner entfernen
for (const d of [...srcDirs].sort((a, b) => b.length - a.length)) {
  let cur = d;
  while (cur && cur !== "." && fs.existsSync(path.join(ROOT, cur)) && fs.readdirSync(path.join(ROOT, cur)).length === 0) {
    fs.rmdirSync(path.join(ROOT, cur));
    cur = path.posix.dirname(cur);
  }
}
console.log("Fertig. Jetzt: node .claude/scripts/umzug.mjs --pruefen, dann bash .claude/scripts/check.sh --force");
