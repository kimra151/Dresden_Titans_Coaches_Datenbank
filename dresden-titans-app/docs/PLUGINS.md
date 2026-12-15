# Plugins & Skills – was aktiv ist und warum

Ein Plugin kann Code mit deinen Nutzerrechten ausführen. Neues immer prüfen: `/plugin` → Plugin → **Will install**.
Installation (mit Rückfrage je Plugin): `bash .claude/scripts/setup-plugins.sh`

Stand 2026-12-14. Ein- und ausgeschaltet wird in den Nutzer-Einstellungen (`~/.claude/settings.json`, `enabledPlugins`), nicht im Projekt. Ausnahme: `impeccable` ist nur für dieses Projekt eingeschaltet, in `../.claude/settings.local.json` im Git-Hauptordner.

## Kern (eingeschaltet)
| Plugin | Herkunft | Sterne (12/2026) | Spart | Qualität |
|---|---|---|---|---|
| `typescript-lsp` | offiziell, Anthropic | – | Datei-Reads | ↑ Typfehler sofort |
| `security-guidance` | offiziell, Anthropic | – | – | ↑ Sicherheit |
| `caveman` | JuliusBrussee (claude-community) | ~126k | Output-Prosa | = (A/B-getestet) |
| `ponytail` | DietrichGebert (claude-community) | ~207k | weniger Code, weniger Output | = / ↑ einfacher Code |
| `impeccable` 4.0.4 | pbakaus (claude-community) | ~125k | – | ↑ Design (ADR 0008) |
| `web-design-guidelines` | Vercel, Kopie in `.claude/skills/` | – | – | ↑ Bedienbarkeit |
| eigene: `test-runner`, `scout`, `umsetzer`, `reviewer`, `projektkarte`, `handoff`, `adr`, `design` | Vorlage | – | Kontext | ↑ |

## Nach Bedarf
Installiert, aber ausgeschaltet: `context7` (aktuelle API-Doku, für Next liegt sie in `node_modules/next/dist/docs/`), `code-simplifier`, `commit-commands`, `claude-code-setup` (einmalig), `playwright`, `frontend-design`, `understand-anything`.
Nicht installiert: `grill-me` (aus mattpocock/skills).

## Geprüft, bewusst nicht aktiv
| Plugin | Grund |
|---|---|
| superpowers | Nicht installiert, obwohl ADR 0003 es vorsah. `setup-plugins.sh` fragt noch danach, dort mit N antworten. Plan, Umsetzung und Review laufen über die eigenen Agents (ADR 0007) |
| mattpocock-skills (komplett) | Doppelt zu den eigenen Agents und Skills; nur grill-me optional |
| andrej-karpathy-skills | Doppelt zu ponytail |
| claude-mem, mem0 | Eingebaute Auto-Memory + handoff reichen; zusätzlicher Kontext je Sitzung |
| ECC | Riesiges Bündel, hohe Kontextkosten |
| context-mode, trueline-mcp | Gleicher Ansatz wie kompactor, siehe dort |
| Serena | Doppelt zum LSP-Plugin |
| Code Review / PR Review Toolkit / Feature Dev | Doppelt zum eigenen `reviewer`, viele Agentenläufe |
| Ralph Loop | Schleifen bis fertig = teuer |
| GitHub MCP | `gh` CLI ist sparsamer |
| UI/UX Pro Max, taste-skill, hallmark, unslop | Gleicher Zweck wie impeccable. Nur nach Beschreibung beurteilt, Code nicht gelesen |
| daisyUI, Material UI, Tabler | Bringen ein eigenes Aussehen mit, wären ein Umbau |
| shadcn/ui | Plugin und MCP nicht nötig, der Befehl reicht. Die Komponenten selbst sind eingerichtet: `components/ui/`, Regeln in `docs/DESIGN.md` |
| kompactor | Seit 2026-12-14 aus: rund 0,5 % geschätzte Ersparnis, aber etwa 0,2 s je Bash- und Lesebefehl (ADR 0007) |

## Wenn etwas komisch läuft
Immer aktive Prompts einzeln abschalten und vergleichen: `/caveman off`, `/ponytail off`.

## Neues Plugin einführen
Baseline mit `/usage` → **ein** Plugin dazu → gleiche Aufgaben → vergleichen → per `/adr` festhalten.

| Datum | Setup | Aufgabe | Tokens/Kosten (/usage) | Qualität ok? |
|---|---|---|---|---|
| | Baseline | | | |
