#!/usr/bin/env bash
# PostToolUse-Hook: formatiert genau die Datei, die Claude gerade geändert hat.
# Bekommt das Hook-JSON auf stdin. Fehlt ein Formatter, passiert einfach nichts.
set -uo pipefail

input=$(cat)
if command -v jq >/dev/null; then
  f=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')
else
  f=$(printf '%s' "$input" | python3 -c 'import sys,json;print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
fi
[ -n "${f:-}" ] && [ -f "$f" ] || exit 0

case "$f" in
  *.ts|*.tsx|*.js|*.jsx|*.json|*.css|*.scss|*.md|*.html|*.yml|*.yaml)
    [ -f node_modules/.bin/prettier ] && node_modules/.bin/prettier --write --ignore-unknown "$f" >/dev/null 2>&1 ;;
  *.py)
    if command -v ruff >/dev/null; then ruff format -q "$f"; elif command -v uv >/dev/null; then uv run ruff format -q "$f" 2>/dev/null; fi ;;
esac
exit 0
