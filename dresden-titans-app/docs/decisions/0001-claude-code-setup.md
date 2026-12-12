# 0001 – Claude-Code-Setup: Bordmittel zuerst, Plugins nur gemessen

Status: angenommen, ergänzt durch 0002
Datum: 2026-12-12

## Kontext
Ein Vorschlag empfahl vier Drittanbieter-Plugins (kompactor, trueline-mcp, Caveman, claude-token-saver) gleichzeitig zum Token-Sparen.
Plugins laufen mit vollen Nutzerrechten, mehrere davon greifen in dieselben Stellen ein (Read/Edit, Bash-Ausgaben, Antwortstil),
und ihre Installationsbefehle haben sich innerhalb weniger Monate geändert.

## Entscheidung
- Geteilte Konfiguration (.claude/settings.json) enthält nur Bordmittel: deny-Regeln, Format-Hook, Stop-Hook mit .claude/scripts/check.sh.
- Kein Drittanbieter-Plugin wird teamweit oder mit autoUpdate committet.
- Persönliche Plugins nur in .claude/settings.local.json, einzeln eingeführt und mit /usage vorher/nachher gemessen (docs/PLUGINS.md).

## Folgen
- Weniger "automatische" Einsparung am ersten Tag, dafür reproduzierbares, updatefestes Verhalten.
- Kontextsparen erfolgt über kurze CLAUDE.md, pfadgebundene Regeln, Skills, Subagents und /clear + handoff.

## Wann neu bewerten
- Wenn /usage zeigt, dass Tool-Ausgaben dauerhaft den Großteil des Verbrauchs ausmachen -> kompactor testen.
