#!/usr/bin/env node
// Domänen-Karte für den Agenten (ersetzt nicht docs/KARTEN.md, sondern ergänzt sie maschinell).
// Konfiguration: .claude/domains.json (Datei -> Domäne)
//
//   node .claude/scripts/domain-map.mjs                 schreibt .claude/domain-map.json
//   node .claude/scripts/domain-map.mjs --check         Exit 1, wenn veraltet oder Dateien ohne Domäne
//   node .claude/scripts/domain-map.mjs --show drills   nur diese Domäne + Nachbarn + genutzte Prisma-Modelle
//   node .claude/scripts/domain-map.mjs --wo lib/x.ts   zu welcher Domäne gehört eine Datei?
//
// Ohne Abhängigkeiten, deterministische Ausgabe (keine Zeitstempel, sortiert).

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CFG_FILE = path.join(ROOT, ".claude/domains.json");
const OUT = path.join(ROOT, ".claude/domain-map.json");
const CODE = /\.(ts|tsx|mts|js|jsx)$/;
const TEST = /\.(test|spec|e2e)\.(ts|tsx)$/;

const cfg = JSON.parse(fs.readFileSync(CFG_FILE, "utf8"));
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const ignored = (f) => (cfg.ignorieren ?? []).some((i) => (i.endsWith("/") ? f.startsWith(i) : f === i));

// ---------- Dateien sammeln ----------
function walk(p, out) {
  if (!fs.existsSync(p)) return out;
  const st = fs.statSync(p);
  if (st.isFile()) { if (CODE.test(p)) out.push(rel(p)); return out; }
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git"].includes(e.name)) continue;
    walk(path.join(p, e.name), out);
  }
  return out;
}
const files = [...new Set(cfg.pruefen.flatMap((r) => walk(path.join(ROOT, r), [])))].filter((f) => !ignored(f)).sort();

// ---------- Domäne einer Datei ----------
const matchers = Object.entries(cfg.domaenen).map(([name, entries]) => [name, entries.map((e) =>
  e.startsWith("re:") ? ((re) => (f) => re.test(f))(new RegExp(e.slice(3)))
    : e.endsWith("/") ? (f) => f.startsWith(e) : (f) => f === e)]);
const domainOf = (f) => (matchers.find(([, ms]) => ms.some((m) => m(f))) ?? [null])[0];

// ---------- Importe auflösen ----------
const fileSet = new Set(files);
function resolveImport(spec, from) {
  let base;
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith(".")) base = rel(path.resolve(ROOT, path.dirname(from), spec));
  else return null;
  for (const c of [base, ...[".ts", ".tsx", ".js", ".mts"].map((x) => base + x), base + "/index.ts", base + "/index.tsx"]) {
    if (fileSet.has(c) || (fs.existsSync(path.join(ROOT, c)) && fs.statSync(path.join(ROOT, c)).isFile())) return c;
  }
  return null;
}
const importsOf = (src) => [...src.matchAll(/(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1] ?? m[2]);

function exportsOf(src) {
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(const|let|function|class|type|interface|enum)\s+(\w+)/g))
    names.add(m[1] === "type" || m[1] === "interface" ? `type ${m[2]}` : m[2]);
  for (const m of src.matchAll(/export\s+(type\s+)?\{([^}]*)\}(?!\s*from)/g))
    for (const part of m[2].split(",")) { const n = part.trim().split(/\s+as\s+/).pop()?.trim(); if (n) names.add(m[1] ? `type ${n}` : n); }
  return [...names].sort();
}

const PRISMA_OPS = "findMany|findUnique|findFirst|findUniqueOrThrow|findFirstOrThrow|create|createMany|update|updateMany|upsert|delete|deleteMany|count|aggregate|groupBy";
const prismaModelsIn = (src) => [...src.matchAll(new RegExp(`\\b(?:prisma|tx|db)\\.(\\w+)\\.(?:${PRISMA_OPS})\\b`, "g"))]
  .map((m) => m[1][0].toUpperCase() + m[1].slice(1));

// ---------- Prisma-Schema kompakt ----------
// Liest prisma/schema.prisma ODER alle .prisma-Dateien unter prisma/ (Multi-File-Schema), ohne migrations/
function prismaSources() {
  const dir = path.join(ROOT, "prisma");
  if (!fs.existsSync(dir)) return "";
  const out = [];
  (function rec(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory() && e.name !== "migrations") rec(path.join(d, e.name));
      else if (e.name.endsWith(".prisma")) out.push(path.join(d, e.name));
    }
  })(dir);
  return out.sort().map((f) => fs.readFileSync(f, "utf8")).join("\n");
}
function parsePrisma() {
  const raw = prismaSources();
  if (!raw) return { models: {}, enums: {} };
  const src = raw.replace(/\/\/.*$/gm, "");
  const models = {}, enums = {};
  for (const [, kind, name, body] of src.matchAll(/\b(model|enum)\s+(\w+)\s*\{([^}]*)\}/g)) {
    const lines = body.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("@@"));
    if (kind === "enum") enums[name] = lines.map((l) => l.split(/\s+/)[0]);
    else models[name] = lines.map((l) => { const [f, t] = l.split(/\s+/); return `${f} ${t}`; });
  }
  return { models, enums };
}

// ---------- Analyse ----------
const domains = Object.fromEntries(Object.keys(cfg.domaenen).map((d) => [d, { dateien: [], tests: [], exporte: {}, nutzt: new Set(), prisma: new Set() }]));
const ohneDomaene = [];
for (const f of files) {
  const d = domainOf(f);
  if (!d) { ohneDomaene.push(f); continue; }
  const D = domains[d];
  const src = fs.readFileSync(path.join(ROOT, f), "utf8");
  if (TEST.test(f)) { D.tests.push(f); continue; }
  D.dateien.push(f);
  if (f.startsWith("lib/")) { const ex = exportsOf(src); if (ex.length) D.exporte[f] = ex; }
  for (const spec of importsOf(src)) {
    const target = resolveImport(spec, f);
    const td = target && domainOf(target);
    if (td && td !== d && td !== cfg.kern) D.nutzt.add(td);
  }
  prismaModelsIn(src).forEach((m) => D.prisma.add(m));
}
const prisma = parsePrisma();
const map = { domaenen: {}, ohneDomaene, prismaModelle: Object.keys(prisma.models).sort() };
for (const [d, D] of Object.entries(domains)) {
  map.domaenen[d] = {
    dateien: D.dateien,
    exporte: D.exporte,
    nutzt: [...D.nutzt].sort(),
    genutztVon: Object.entries(domains).filter(([o, O]) => o !== d && O.nutzt.has(d)).map(([o]) => o).sort(),
    prismaModelle: [...D.prisma].filter((m) => prisma.models[m]).sort(),
    tests: D.tests,
    testBefehl: D.tests.length ? cfg.testBefehl.replace("{dateien}", D.tests.join(" ")) : null,
  };
}
const json = JSON.stringify(map, null, 1) + "\n";

// ---------- Modi ----------
const argAfter = (flag) => process.argv[process.argv.indexOf(flag) + 1];
if (process.argv.includes("--wo")) {
  const f = argAfter("--wo");
  console.log(domainOf(f) ?? "(keine Domäne – in .claude/domains.json eintragen)");
} else if (process.argv.includes("--show")) {
  const d = argAfter("--show");
  const D = map.domaenen[d];
  if (!D) { console.error(`Domäne "${d}" unbekannt. Vorhanden: ${Object.keys(map.domaenen).join(", ")}`); process.exit(2); }
  const nachbarn = Object.fromEntries([...new Set([...D.nutzt, ...D.genutztVon])].map((n) => [n, { exporte: map.domaenen[n].exporte }]));
  const modelle = Object.fromEntries(D.prismaModelle.map((m) => [m, prisma.models[m]]));
  const enumsGenutzt = Object.fromEntries(Object.entries(prisma.enums).filter(([e]) => Object.values(modelle).flat().some((l) => l.split(" ")[1]?.replace(/[?\[\]]/g, "") === e)));
  console.log(JSON.stringify({ domaene: d, ...D, nachbarn, prisma: { modelle, enums: enumsGenutzt }, andereDomaenen: Object.keys(map.domaenen).filter((n) => n !== d && !(n in nachbarn)) }, null, 1));
} else if (process.argv.includes("--check")) {
  let fail = false;
  if (ohneDomaene.length) { console.error(`Dateien ohne Domäne (in .claude/domains.json eintragen):\n  ${ohneDomaene.join("\n  ")}`); fail = true; }
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (current !== json) { console.error("Die Domänen-Karte ist veraltet. Bitte `pnpm map:build` ausführen."); fail = true; }
  if (fail) process.exit(1);
  console.log("Domänen-Karte ist aktuell.");
} else {
  fs.writeFileSync(OUT, json);
  const n = Object.values(map.domaenen).reduce((a, D) => a + D.dateien.length, 0);
  console.log(`.claude/domain-map.json: ${Object.keys(map.domaenen).length} Domänen, ${n} Dateien, ${ohneDomaene.length} ohne Domäne`);
}
