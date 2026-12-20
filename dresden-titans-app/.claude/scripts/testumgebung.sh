#!/usr/bin/env bash
# Testumgebung: Kopie des Projekts mit Wegwerf-Datenbank, Beispieldaten und nachgestelltem Login.
#   1. bash .claude/scripts/testumgebung.sh   überträgt den Code in die Kopie. Nach jeder Änderung erneut ausführen,
#                                             der laufende Server übernimmt sie.
#   2. "test" aus .claude/launch.json starten (http://localhost:3100). Jeder Start beginnt mit frischen Daten,
#      nötig auch nach Änderungen an prisma/ oder den Paketen. "test-prod" nutzt `next build` und `next start`.
# Getrennt, weil macOS der Desktop-App den Zugriff auf Skripte im Ordner Schreibtisch verweigert.
#
# User wechseln: Auswahl oben rechts oder Cookie "as" (admin, headcoach, coach, jugend, gesperrt, neu, leer = abgemeldet).
# Datenbank:     psql postgresql://postgres@127.0.0.1:23100/test
# Mails und Clerk-Aufrufe stehen im Server-Log. Clerk-Ausfall: Datei "clerk-down" in der Kopie anlegen.
# Zweite Umgebung: TEST_PORT=3101 davor setzen, dann testumgebung/serve.sh in deren Kopie starten (Datenbank auf 23101).
# Nicht abgedeckt: proxy.ts, echtes Clerk, Uploads zu R2, Versand über Resend.
set -euo pipefail
cd "$(dirname "$0")/../.."

port=${TEST_PORT:-3100}
# Der Wert landet in Pfaden, in denen gelöscht wird
[[ $port =~ ^[1-9][0-9]{3,4}$ ]] || { echo "TEST_PORT muss eine Portnummer sein."; exit 1; }
root="$HOME/Library/Caches/dresden-titans-test-$port"
app="$root/app"
[ -f node_modules/.pnpm/lock.yaml ] || { echo "Erst pnpm install ausführen."; exit 1; }

# Geklont statt kopiert (APFS), braucht kaum Platz. Nur neu, wenn sich die Pakete geändert haben.
if ! cmp -s node_modules/.pnpm/lock.yaml "$app/node_modules/.pnpm/lock.yaml"; then
  if ps -p "$(cat "$root/serve.pid" 2>/dev/null)" -o command= 2>/dev/null | grep -q serve.sh; then
    echo "Pakete geändert: erst den Server auf Port $port stoppen."; exit 1
  fi
  mkdir -p "$app"
  rm -rf "$root/node_modules" "$app/node_modules" "$app/.next"
  cp -cR node_modules "$root/node_modules" && mv "$root/node_modules" "$app/node_modules"
fi

# Ohne Zugangsdaten und ohne proxy.ts, das echtes Clerk braucht
rsync -a --delete --exclude='.env*' --exclude=/secrets --exclude='*.pem' --exclude='*.key' \
  --exclude=/.git --exclude=/.claude --exclude=/.next --exclude=/node_modules --exclude='*.tsbuildinfo' \
  --exclude=/next-env.d.ts --exclude=/tsconfig.json --exclude=/proxy.ts --exclude=/testumgebung --exclude=/clerk-down ./ "$app/"
rsync -a --delete .claude/testumgebung/ "$app/testumgebung/"

# Nur die Kopie kennt die Attrappen. Schreiben nur bei Änderung, sonst startet Next jedes Mal neu.
node -e '
  const fs = require("fs"), [target] = process.argv.slice(1);
  const config = JSON.parse(fs.readFileSync("tsconfig.json", "utf8"));
  Object.assign(config.compilerOptions.paths, {
    "@clerk/nextjs": ["./testumgebung/stub/client.tsx"],
    "@clerk/nextjs/server": ["./testumgebung/stub/server.ts"],
    "@/shared/lib/mail": ["./testumgebung/stub/mail.ts"],
  });
  const text = JSON.stringify(config, null, 2) + "\n";
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== text) fs.writeFileSync(target, text);
' "$app/tsconfig.json"
echo "Übertragen nach $app"
