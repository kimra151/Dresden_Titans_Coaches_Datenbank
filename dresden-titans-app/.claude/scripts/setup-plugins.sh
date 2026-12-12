#!/usr/bin/env bash
# Installiert die geprüften Plugins für dieses Projekt (Benutzer-Scope, nichts wird teamweit committet).
# Fragt vor jedem Schritt nach. Aufruf im Projektordner:  bash .claude/scripts/setup-plugins.sh
set -uo pipefail
cd "$(dirname "$0")/../.."

command -v claude >/dev/null || { echo "Claude Code CLI nicht gefunden (claude)."; exit 1; }
ask() { read -r -p "$1 [j/N] " a; [[ "$a" =~ ^[jJyY]$ ]]; }

echo "== 1. Code-Intelligenz (offizielles Anthropic-Plugin, LSP) =="
lsp=""; bin=""; hint=""
if [ -f tsconfig.json ] || [ -f package.json ]; then
  lsp=typescript-lsp; bin=typescript-language-server; hint="npm install -g typescript-language-server typescript"
elif [ -f pyproject.toml ] || [ -f requirements.txt ]; then
  lsp=pyright-lsp; bin=pyright-langserver; hint="npm install -g pyright   (oder: pipx install pyright)"
elif [ -f go.mod ]; then
  lsp=gopls-lsp; bin=gopls; hint="go install golang.org/x/tools/gopls@latest"
elif [ -f Cargo.toml ]; then
  lsp=rust-analyzer-lsp; bin=rust-analyzer; hint="rustup component add rust-analyzer"
fi

if [ -z "$lsp" ]; then
  echo "Kein Stack erkannt. Später erneut ausführen oder Plugin manuell wählen:"
  echo "  https://code.claude.com/docs/en/plugins/code-intelligence"
else
  if ! command -v "$bin" >/dev/null; then
    echo "Sprachserver '$bin' fehlt. Installieren mit:"; echo "  $hint"
    ask "Jetzt ausführen?" && eval "$hint"
  fi
  ask "Plugin $lsp@claude-plugins-official installieren?" && claude plugin install "$lsp@claude-plugins-official"
fi

echo
echo "== 2. kompactor (Drittanbieter, kürzt Tool-Ausgaben; Fehler bleiben erhalten) =="
echo "Projekt-Stufe steht in .kompactor.json (2 = Quality)."
if ask "kompactor installieren?"; then
  claude plugin marketplace add amarkum/kompactor
  # Der Plugin-Name hat sich mehrfach geändert -> den nehmen, den der Marketplace gerade anbietet.
  claude plugin install amarkum@kompactor 2>/dev/null \
    || claude plugin install stackcone@kompactor 2>/dev/null \
    || claude plugin install kompactor@kompactor \
    || echo "Bitte in Claude Code '/plugin' öffnen und den Namen im kompactor-Marketplace ablesen."
  echo "Danach in einer Claude-Code-Sitzung einmalig: /kompactor start   und Claude Code neu starten."
fi

echo
echo "== 3. security-guidance (offiziell, Anthropic) =="
echo "Mustercheck bei jeder Änderung (kostenlos) + Review bei jedem Commit. Review nach jedem Zug ist"
echo "in .claude/settings.json abgeschaltet (ENABLE_STOP_REVIEW=0), um Tokens zu sparen. Braucht Python >= 3.10."
ask "security-guidance installieren?" && claude plugin install security-guidance@claude-plugins-official

echo
echo "== 4. Context7 (offizieller Marketplace, Anbieter Upstash) =="
echo "Aktuelle, versionsgenaue Bibliotheks-Doku statt veraltetem Wissen oder Webseiten-Abrufen."
echo "Hinweis: Suchanfragen gehen an den gehosteten Dienst von Upstash."
ask "context7 installieren?" && claude plugin install context7@claude-plugins-official

echo
echo "== 5. Optional / nach Bedarf =="
echo "  code-simplifier   – Agent räumt frisch geänderten Code auf, ohne Verhalten zu ändern"
echo "  commit-commands   – /commit, Push, PR in einem Schritt"
echo "  claude-code-setup – EINMAL laufen lassen (schlägt Hooks/Skills vor), danach wieder deinstallieren"
echo "  playwright        – nur bei Web-Frontend: Browser-Tests"
echo "  frontend-design   – nur bei UI-Arbeit"
for p in code-simplifier commit-commands claude-code-setup playwright frontend-design; do
  ask "  $p installieren?" && claude plugin install "$p@claude-plugins-official"
done

echo
echo "== 6. Community, top-bewertet (über Anthropics Community-Marketplace, auf Commit gepinnt) =="
claude plugin marketplace add anthropics/claude-plugins-community 2>/dev/null
echo "  superpowers – Arbeitsablauf: Brainstorming → Plan → TDD → Review (offizieller Marketplace)"
ask "  superpowers installieren?" && claude plugin install superpowers@claude-plugins-official
echo "  caveman     – knappe Antworten; Code, Befehle, Fehlermeldungen bleiben Zeichen für Zeichen"
ask "  caveman installieren?" && claude plugin install caveman@claude-community
echo "  ponytail    – einfachste funktionierende Lösung; kürzt nie Validierung/Sicherheit"
ask "  ponytail installieren?" && claude plugin install ponytail@claude-community

echo
echo "== 7. Optional =="
echo "  understand-anything – Wissensgraph für große, fremde Codebasen"
ask "  understand-anything installieren?" && claude plugin install understand-anything@claude-community
echo "  grill-me (aus mattpocock/skills) – lässt dich vor dem Bauen deinen Plan verteidigen"
echo "  Erst ansehen: npx skills add mattpocock/skills --list   (dann nur grill-me wählen)"

echo
echo "Fertig. Prüfen in Claude Code:  /plugin  (Tab Installed + Errors),  /kompactor status,  /usage"
