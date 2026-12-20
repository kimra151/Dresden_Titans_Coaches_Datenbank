#!/usr/bin/env bash
# Ein Einstiegspunkt für "ist die Arbeit fertig?".
#   check.sh          Stop-Hook: prüft nur, wenn sich seit der letzten Prüfung Code geändert hat.
#                     Exit != 0 schickt Claude zurück an die Arbeit, für denselben Stand nur einmal.
#   check.sh --force  Prüft immer (von Hand, vor Commits, Subagent test-runner).
# Pausieren: Datei .claude/check-disabled anlegen.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 1

force=0; [ "${1:-}" = "--force" ] && force=1
if [ "$force" = 0 ] && [ -f .claude/check-disabled ]; then
  echo "check.sh: pausiert (.claude/check-disabled vorhanden)."; exit 0
fi

# Fingerabdruck aller Code-Dateien, auch neuer und gelöschter. Erfasst ebenso Änderungen per Bash.
state=$(git ls-files -zco --exclude-standard -- \
  '*.ts' '*.tsx' '*.js' '*.mjs' '*.css' '*.prisma' '*.json' 'pnpm-lock.yaml' \
  | xargs -0 shasum 2>/dev/null | shasum | cut -d' ' -f1)
stamp=node_modules/.cache/claude-check
if [ "$force" = 0 ] && [ "$(cat "$stamp" 2>/dev/null)" = "$state" ]; then exit 0; fi

# Bei einem Fehler landen nur die ersten 40 Zeilen im Kontext, ohne die bestandenen Tests. Der Rest steht im Protokoll.
fail=0
mkdir -p "$(dirname "$stamp")"
step() {
  local name=$1 log="$stamp-$1.log" short; shift
  if "$@" >"$log" 2>&1; then echo "ok     $name"; return; fi
  fail=1
  short=$(grep -vE '^ *(✔|▶) ' "$log")
  printf 'FEHLER %s\n%s\n' "$name" "$(sed -n 1,40p <<<"$short")"
  if [ "$(wc -l <<<"$short")" -gt 40 ]; then echo "… gekürzt, alles in $log"; fi
}
# Alte Lint-Fehler stehen in eslint-suppressions.json, nur neue schlagen an. Warnungen zählen nicht.
step type-check pnpm -s type-check
step lint pnpm exec eslint . --quiet --cache --cache-location node_modules/.cache/eslint/ --pass-on-unpruned-suppressions
# Format fest vorgeben: Node 20 schreibt ohne Terminal TAP (gemessen, Node 24 nicht). Dann greift der Filter oben nicht
# und ein später Fehler fehlt in der Kurzfassung.
step test env NODE_OPTIONS="${NODE_OPTIONS:-} --test-reporter=spec" pnpm -s test
step map pnpm -s map:check
step sizes pnpm -s sizes:check

echo "$state" > "$stamp"
exit "$fail"
