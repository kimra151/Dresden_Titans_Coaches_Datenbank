#!/usr/bin/env bash
# Ein Einstiegspunkt für "ist die Arbeit fertig?".
# Wird vom Stop-Hook aufgerufen: Exit != 0 schickt Claude zurück an die Arbeit.
# Passe die Befehle an deinen Stack an. Läuft nichts, endet das Skript mit 0,
# damit der Hook ein leeres Projekt nicht blockiert.
set -euo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}"

# Bestehende Projekte: solange diese Markierung existiert, blockiert der Stop-Hook nicht.
# Löschen, sobald `bash .claude/scripts/check.sh` einmal grün durchläuft.
if [ -f .claude/check-disabled ] && [ "${1:-}" != "--force" ]; then
  echo "check.sh: pausiert (.claude/check-disabled vorhanden)."; exit 0
fi

ran=0

if [ -f package.json ]; then
  ran=1
  if command -v pnpm >/dev/null && [ -f pnpm-lock.yaml ]; then pm=pnpm; else pm=npm; fi
  # Nur Skripte ausführen, die es in package.json auch gibt
  for s in typecheck type-check lint test; do
    if node -e "process.exit(require('./package.json').scripts?.['$s'] ? 0 : 1)" 2>/dev/null; then
      echo "▶ $pm run $s"
      $pm run -s "$s"
    fi
  done
fi

if [ -f pyproject.toml ]; then
  ran=1
  run() { if command -v uv >/dev/null; then uv run "$@"; else "$@"; fi; }
  if command -v ruff >/dev/null || command -v uv >/dev/null; then echo "▶ ruff check"; run ruff check . ; fi
  if [ -d tests ]; then echo "▶ pytest"; run pytest -q; fi
fi

if [ "$ran" -eq 0 ]; then
  echo "check.sh: noch keine Checks eingerichtet (ok)."
fi
