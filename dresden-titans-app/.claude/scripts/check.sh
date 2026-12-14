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

# Alte Lint-Fehler stehen in eslint-suppressions.json, nur neue schlagen an. Warnungen zählen nicht.
fail=0
step() {
  local name=$1 out; shift
  if out=$("$@" 2>&1); then echo "ok     $name"; else fail=1; printf 'FEHLER %s\n%s\n' "$name" "$out"; fi
}
step type-check pnpm -s type-check
step lint pnpm exec eslint . --quiet --cache --cache-location node_modules/.cache/eslint/ --pass-on-unpruned-suppressions
step test pnpm -s test

mkdir -p "$(dirname "$stamp")" && echo "$state" > "$stamp"
exit "$fail"
