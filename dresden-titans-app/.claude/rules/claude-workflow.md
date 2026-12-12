# Arbeitsweise mit Claude Code (aus der Projektvorlage)

## Orientierung
- Projektstruktur steht in docs/ARCHITECTURE.md (Skill `projektkarte`). Erst dort nachsehen, dann gezielt lesen.
- Symbole über das LSP-Tool finden (Definition, Referenzen) statt per Textsuche ganze Dateien zu lesen.
- Lange Testläufe und Log-Analyse an den Subagent `test-runner` geben, Suchen an `scout`.

## Antwortstil
- Kurze Prosa übernimmt das Plugin Caveman. Bei Entscheidungen, Risiken und Fehlerursachen trotzdem in ganzen Sätzen erklären.
- Unveränderten Code nicht erneut ausgeben.

## Compact instructions
Beim Zusammenfassen behalten: aktuelle Aufgabe, geänderte Dateien, offene Fehler mit Datei:Zeile, getroffene Entscheidungen. Verwerfen: vollständige Tool-Ausgaben und bereits gelöste Irrwege.

## Projektstand
- docs/STATUS.md wird beim Sitzungsstart automatisch geladen. Ab ~70 % Kontext meldet sich der Kontext-Wächter: dann `handoff`, danach `/clear`.
