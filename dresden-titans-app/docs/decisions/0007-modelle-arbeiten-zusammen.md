# 0007 – Modelle arbeiten zusammen, Prüfung läuft automatisch

Status: angenommen (ergänzt 0002)
Datum: 2026-12-14

## Kontext
Auswertung der bisherigen Sitzungen: Das Hauptmodell erledigte fast alles selbst, die Projekt-Subagents liefen nie. Bei Opus lagen im Schnitt 164.000 Tokens Kontext je Aufruf an. Die Projektkarte war leer, und der Stop-Hook war wegen alter Lint-Fehler abgeschaltet.

## Entscheidung
- Aufgabenteilung: Hauptsitzung entwirft und entscheidet, `scout` und `test-runner` (Haiku) suchen und führen aus, `umsetzer` (Sonnet) setzt fertige Pläne um, `reviewer` (Opus) prüft. Regeln in `.claude/rules/claude-workflow.md`.
- Der Stop-Hook ist wieder aktiv. Er prüft nur bei geändertem Code und meldet denselben Stand nur einmal.
- Die Regeln zur Ablage stehen in `docs/ARCHITECTURE.md`.
- Alte Lint-Fehler sind in `eslint-suppressions.json` eingefroren, neue schlagen an. Warnungen zählen im Hook nicht.
- Automatische Kompaktierung bei 200.000 Tokens statt 650.000 (Benutzer-Einstellung).
- kompactor ist abgeschaltet (Punkt 2 aus 0002). Es schätzt seine Ersparnis auf Stufe 2 selbst auf 0,5 %, seine Hooks kosten rund 0,2 s je Bash- und Lesebefehl. Zurückholen: `claude plugin enable amarkum@kompactor`, neue Sitzung, `/kompactor start`.

## Folgen
- Jeder Subagent-Start kostet eigenen Kontext, deshalb gelten Schwellen und Kleines bleibt in der Hauptsitzung.
- Nach Codeänderungen dauert das Ende einer Antwort einige Sekunden länger.
- Längere Sitzungen kompaktieren öfter. `handoff` und `/clear` werden wichtiger.

## Wann neu bewerten
Nach zwei Wochen: Werden die Subagents genutzt, und sinkt der Kontext je Aufruf? Wenn nicht, Regeln kürzen oder Agents entfernen.
