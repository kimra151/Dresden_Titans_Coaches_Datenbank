#!/usr/bin/env node
// A/B-Vergleich zweier Git-Branches mit Claude Code (headless), z. B. "main" (vorher) gegen "agent-setup" (nachher).
// Kostet Kontingent. Aufgaben stehen in .claude/vergleich/aufgaben.json (Vorlage: aufgaben.example.json).
//
//   node .claude/scripts/agent-vergleich.mjs --branches main,agent-setup --runs 3
//   Optionen: --aufgaben <datei> --model <name> --concise --behalten --install "<befehl>" --timeout-min 20
//
// Sicherheit (Datenbank!):
//   - Jeder Lauf in einem frischen Git-Worktree im System-Temp. .env ist nicht eingecheckt und fehlt dort.
//   - DATABASE_URL/DIRECT_URL zeigen auf eine ungültige Adresse.
//   - Der Agent darf nur Lesen/Bearbeiten und eine feste Liste von Prüfbefehlen ausführen; db:/prisma-Befehle sind gesperrt.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";

const arg = (n, d) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
const REPO = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const BRANCHES = arg("branches", "main,agent-setup").split(",");
const RUNS = Number(arg("runs", "1"));
const AUFGABEN_FILE = path.resolve(REPO, arg("aufgaben", ".claude/vergleich/aufgaben.json"));
const MODEL = arg("model", "");
const CONCISE = process.argv.includes("--concise");
const BEHALTEN = process.argv.includes("--behalten");
const INSTALL = arg("install", "pnpm install --frozen-lockfile --prefer-offline");
const TIMEOUT = Number(arg("timeout-min", "20")) * 60_000;
const CLAUDE = process.env.CLAUDE_BIN ?? "claude";

const cfg = JSON.parse(fs.readFileSync(AUFGABEN_FILE, "utf8"));
const TASKS = cfg.aufgaben;
const ONLY = arg("tasks", "");
const tasks = ONLY ? TASKS.filter((t) => ONLY.split(",").includes(t.id)) : TASKS;

const ALLOWED = [
  "Read", "Edit", "Write", "Grep", "Glob",
  "Bash(pnpm test:*)", "Bash(pnpm exec tsx --test:*)", "Bash(pnpm type-check)", "Bash(pnpm lint:*)",
  "Bash(bash .claude/scripts/check.sh:*)", "Bash(pnpm map:*)", "Bash(pnpm sizes:*)", "Bash(pnpm cochange:*)",
  "Bash(node .claude/scripts/domain-map.mjs:*)", "Bash(node .claude/scripts/cochange.mjs:*)", "Bash(node .claude/scripts/file-size-report.mjs:*)",
  "Bash(git diff:*)", "Bash(git status)",
].join(",");
const DENIED = ["Bash(pnpm db:*)", "Bash(pnpm exec prisma:*)", "Bash(prisma:*)", "Bash(npx prisma:*)", "Bash(pnpm prisma:*)"].join(",");
const SAFE_ENV = { ...process.env, DATABASE_URL: "postgresql://blockiert@127.0.0.1:9/blockiert", DIRECT_URL: "postgresql://blockiert@127.0.0.1:9/blockiert" };

const RUNDIR = path.join(os.tmpdir(), "agent-vergleich");
fs.mkdirSync(RUNDIR, { recursive: true });
const CSV = path.join(REPO, ".claude/vergleich/ergebnisse.csv");
if (!fs.existsSync(CSV)) fs.writeFileSync(CSV, "zeit,lauf,branch,aufgabe,stil,erfolg,abnahme,pruefung,kosten_usd,schritte,input,cache_read,cache_write,output,dateien_geaendert,dauer_s,fehler\n");
const sh = (cmd, cwd, extra = {}) => spawnSync("bash", ["-lc", cmd], { cwd, encoding: "utf8", env: SAFE_ENV, timeout: 20 * 60_000, ...extra });

const rows = [];
for (let r = 1; r <= RUNS; r++) for (const t of tasks) for (const b of BRANCHES) {
  const id = `${Date.now()}-${b.replace(/\W/g, "_")}-${t.id}-r${r}`;
  const dir = path.join(RUNDIR, id);
  console.log(`▶ Lauf ${r} · ${b} · ${t.id}`);
  execFileSync("git", ["worktree", "add", "--detach", dir, b], { cwd: REPO, stdio: "ignore" });
  try {
    if (INSTALL && sh(INSTALL, dir).status !== 0) throw new Error("Installation fehlgeschlagen");
    if (CONCISE) { fs.mkdirSync(path.join(dir, ".claude"), { recursive: true }); fs.writeFileSync(path.join(dir, ".claude/settings.local.json"), JSON.stringify({ outputStyle: "Concise" })); }

    const args = ["-p", t.prompt, "--output-format", "json", "--permission-mode", "acceptEdits", "--allowedTools", ALLOWED, "--disallowedTools", DENIED];
    if (MODEL) args.push("--model", MODEL);
    const t0 = Date.now();
    const res = spawnSync(CLAUDE, args, { cwd: dir, encoding: "utf8", env: SAFE_ENV, timeout: TIMEOUT, maxBuffer: 64 * 1024 * 1024 });
    const dauer = Math.round((Date.now() - t0) / 1000);
    let j = {}, fehler = "";
    try { j = JSON.parse(res.stdout); } catch { fehler = String(res.error?.message ?? res.stderr ?? "keine JSON-Ausgabe").slice(0, 120).replace(/[\n,]/g, " "); }
    const u = j.usage ?? {};

    let abnahme = "–";
    if (t.abnahmeDatei) {
      const ziel = path.join(dir, t.abnahmeZiel ?? `lib/__abnahme_${t.id}.test.ts`);
      fs.copyFileSync(path.resolve(REPO, t.abnahmeDatei), ziel);
      abnahme = sh((cfg.abnahmeBefehl ?? "pnpm exec tsx --test {datei}").replace("{datei}", path.relative(dir, ziel)), dir).status === 0 ? 1 : 0;
      fs.rmSync(ziel);
    }
    const pruefung = sh(t.pruefung ?? cfg.pruefung ?? "pnpm type-check && pnpm test", dir).status === 0 ? 1 : 0;
    const geaendert = sh("git status --porcelain | grep -v -E 'node_modules|settings.local.json' | wc -l", dir).stdout.trim();
    const erfolg = pruefung === 1 && abnahme !== 0 ? 1 : 0;
    const row = [new Date().toISOString(), r, b, t.id, CONCISE ? "concise" : "standard", erfolg, abnahme, pruefung,
      j.total_cost_usd ?? "", j.num_turns ?? "", u.input_tokens ?? "", u.cache_read_input_tokens ?? "", u.cache_creation_input_tokens ?? "",
      u.output_tokens ?? "", geaendert, dauer, fehler];
    fs.appendFileSync(CSV, row.join(",") + "\n");
    rows.push({ b, erfolg, kosten: j.total_cost_usd, schritte: j.num_turns, output: u.output_tokens, dateien: Number(geaendert) });
    console.log(`  Erfolg ${erfolg ? "ja" : "nein"} (Abnahme ${abnahme}, Prüfung ${pruefung}) · ${j.total_cost_usd ?? "?"} $ · ${j.num_turns ?? "?"} Schritte · ${geaendert} Dateien geändert · ${dauer}s${fehler ? " · " + fehler : ""}`);
  } catch (e) {
    console.log(`  Abbruch: ${e.message}`);
    fs.appendFileSync(CSV, [new Date().toISOString(), r, b, t.id, CONCISE ? "concise" : "standard", 0, "", "", "", "", "", "", "", "", "", "", e.message].join(",") + "\n");
  } finally {
    if (!BEHALTEN) execFileSync("git", ["worktree", "remove", "--force", dir], { cwd: REPO, stdio: "ignore" });
  }
}

const med = (xs) => { const s = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
console.log("\nBranch | Erfolg | Median $ | Median Schritte | Median Output-Tokens | Median geänderte Dateien");
for (const b of BRANCHES) {
  const rs = rows.filter((x) => x.b === b);
  console.log(`${b} | ${rs.filter((x) => x.erfolg).length}/${rs.length} | ${med(rs.map((x) => x.kosten))} | ${med(rs.map((x) => x.schritte))} | ${med(rs.map((x) => x.output))} | ${med(rs.map((x) => x.dateien))}`);
}
console.log(`\nRohdaten: ${path.relative(REPO, CSV)}${BEHALTEN ? ` · Worktrees behalten unter ${RUNDIR} (mit "git worktree prune" aufräumen)` : ""}`);
