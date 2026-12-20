#!/usr/bin/env node
// Zeigt, welche Dateien laut Git-Historie zusammen mit <datei> geändert werden.
// Markiert Partner OHNE Import-Beziehung: Diese Kopplung sieht weder der
// Agent noch die Domänen-Karte (STRATUM: 47,3 % der Co-Change-Paare).
//
//   node .claude/scripts/cochange.mjs lib/actions/drills.ts
//   node .claude/scripts/cochange.mjs <datei> --min 3 --top 10
// Doku, Lockfiles und package.json werden ignoriert (sonst nur Rauschen).

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : def;
};
const MIN = opt("min", 3);
const TOP = opt("top", 10);

if (!target) {
  console.error("Aufruf: node scripts/cochange.mjs <datei> [--min 3] [--top 10]");
  process.exit(2);
}
const file = path.relative(process.cwd(), path.resolve(target)).split(path.sep).join("/");

// Commits, die die Datei enthalten
let shas;
try {
  shas = execFileSync("git", ["log", "--follow", "--pretty=format:%H", "-n", "2000", "--", file], {
    encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }).split("\n").filter(Boolean);
} catch {
  console.error("Keine Git-Historie gefunden.");
  process.exit(1);
}
if (!shas.length) {
  console.log(`${file}: keine Commits gefunden.`);
  process.exit(0);
}

const counts = {};
for (const sha of shas) {
  const changed = execFileSync("git", ["show", "--name-only", "--pretty=format:", sha], { encoding: "utf8" })
    .split("\n").map((s) => s.trim()).filter(Boolean);
  for (const f of new Set(changed)) if (f !== file && !/(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|package\.json|domain-map\.json|size-baseline\.json)$|^docs\/|^\.claude\//.test(f)) counts[f] = (counts[f] ?? 0) + 1;
}

const read = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return ""; } };
const stem = (f) => path.posix.basename(f).replace(/\.(ts|tsx|js|jsx|mts|prisma)$/, "");
const importsOf = (src) => [...src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
const linked = (a, b) => {
  const ia = importsOf(read(a)), ib = importsOf(read(b));
  return ia.some((s) => s.endsWith(stem(b)) || s.endsWith(`/${path.posix.dirname(b).split("/").pop()}/contract`) && stem(b) === "contract")
      || ib.some((s) => s.endsWith(stem(a)));
};

const rows = Object.entries(counts)
  .filter(([, n]) => n >= MIN)
  .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
  .slice(0, TOP);

console.log(`${file}: ${shas.length} Commits\n`);
if (!rows.length) {
  console.log(`Keine Datei wurde mindestens ${MIN}-mal mitgeändert.`);
  process.exit(0);
}
for (const [f, n] of rows) {
  const share = Math.round((n / shas.length) * 100);
  const tag = fs.existsSync(f) ? (linked(file, f) ? "Import     " : "KEIN Import") : "alter Pfad ";
  console.log(`  ${String(share).padStart(3)}%  (${n}x)  ${tag}  ${f}`);
}
console.log("\nKEIN Import = versteckte Kopplung: bei Änderungen mitprüfen. \"alter Pfad\" = Datei wurde verschoben/gelöscht (Ziel mit pnpm map:wo bzw. git log --follow finden).");
