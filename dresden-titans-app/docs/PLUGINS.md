# Plugins & Skills – was aktiv ist und warum

Ein Plugin kann Code mit deinen Nutzerrechten ausführen. Neues immer prüfen: `/plugin` → Plugin → **Will install**.
Installation (mit Rückfrage je Plugin): `bash .claude/scripts/setup-plugins.sh`

## Kern
| Plugin | Herkunft | Sterne (12/2026) | Spart | Qualität |
|---|---|---|---|---|
| `<sprache>-lsp` | offiziell, Anthropic | – | Datei-Reads | ↑ Typfehler sofort |
| `security-guidance` | offiziell, Anthropic | – | – | ↑ Sicherheit |
| `context7` | Upstash | ~65k | Web-Abrufe, Fehlversuche | ↑ aktuelle API-Doku |
| `superpowers` | obra (offizieller Marketplace) | ~335k | Nacharbeit | ↑ Plan, TDD, Review |
| `caveman` | JuliusBrussee (claude-community) | ~126k | Output-Prosa | = (A/B-getestet) |
| `ponytail` | DietrichGebert (claude-community) | ~207k | weniger Code, weniger Output | = / ↑ einfacher Code |
| eigene: `test-runner`, `scout`, `umsetzer`, `reviewer`, `projektkarte`, `handoff`, `adr` | Vorlage | – | Kontext | ↑ |

## Nach Bedarf
`code-simplifier`, `commit-commands`, `claude-code-setup` (einmalig), `playwright`, `frontend-design`, `understand-anything`, `grill-me` (aus mattpocock/skills).

## Geprüft, bewusst nicht aktiv
| Plugin | Grund |
|---|---|
| mattpocock-skills (komplett) | Doppelt zu superpowers; nur grill-me optional |
| andrej-karpathy-skills | Doppelt zu superpowers + ponytail |
| claude-mem, mem0 | Eingebaute Auto-Memory + handoff reichen; zusätzlicher Kontext je Sitzung |
| ECC | Riesiges Bündel, hohe Kontextkosten |
| context-mode, trueline-mcp | Doppelt zu kompactor |
| Serena | Doppelt zum LSP-Plugin |
| Code Review / PR Review Toolkit / Feature Dev | Doppelt zu superpowers + reviewer, viele Agentenläufe |
| Ralph Loop | Schleifen bis fertig = teuer |
| GitHub MCP | `gh` CLI ist sparsamer |
| kompactor | Seit 2026-12-14 aus: rund 0,5 % geschätzte Ersparnis, aber etwa 0,2 s je Bash- und Lesebefehl (ADR 0007) |

## Wenn etwas komisch läuft
Immer aktive Prompts einzeln abschalten und vergleichen: `/caveman off`, `/ponytail off`. Superpowers per `/plugin` deaktivieren.

## Neues Plugin einführen
Baseline mit `/usage` → **ein** Plugin dazu → gleiche Aufgaben → vergleichen → per `/adr` festhalten.

| Datum | Setup | Aufgabe | Tokens/Kosten (/usage) | Qualität ok? |
|---|---|---|---|---|
| | Baseline | | | |
