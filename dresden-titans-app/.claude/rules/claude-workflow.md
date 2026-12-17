# Arbeitsweise mit Claude Code (aus der Projektvorlage)

## Orientierung
- Projektstruktur steht in docs/ARCHITECTURE.md (Skill `projektkarte`). Erst dort nachsehen, dann gezielt lesen.
- Symbole über das LSP-Tool finden (Definition, Referenzen) statt per Textsuche ganze Dateien zu lesen.
- `node_modules/next/dist/docs/` nur für die Next-API lesen, die gerade geändert wird, nicht auf Vorrat.

- Neue Dateien nach dem Abschnitt „Ordnung halten“ in docs/ARCHITECTURE.md ablegen. Verschiebt oder löscht eine Änderung Module, die Karte im selben Zug anpassen.
- `docs/archiv/` nicht durchsuchen, der Inhalt ist überholt.

## Zusammenarbeit der Modelle
Der Nutzer wünscht ausdrücklich, dass Claude die folgenden Subagents von sich aus einsetzt. Eine Rückfrage ist nicht nötig.

| Schritt | Wer | Wann |
|---|---|---|
| Suchen | `scout` (Haiku) | mehr als drei Dateien zu durchsuchen |
| Entwerfen, entscheiden, Fehler suchen | Hauptsitzung (Sonnet) | immer |
| Schwieriges absichern | `advisor` (Opus) | Entwurf einer ganzen Ansicht, Architektur, Datenmodell, Rechte, oder nach zwei erfolglosen Versuchen an einem Fehler |
| Umsetzen | `umsetzer` (Sonnet) | Plan steht, mehr als zwei Dateien |
| Build, lange Läufe, Logs | `test-runner` (Haiku) | viel Ausgabe zu erwarten |
| Prüfen | `reviewer` (Opus) | größere Änderung, sonst immer bei Auth, Rechten, Datenbank, Uploads |

- `advisor` liest das ganze Gespräch mit. Bei Routine (Texte, Abstände, einzelne Korrekturen, Doku) nicht aufrufen.
- Kleines direkt erledigen. Jeder Start kostet eigenen Kontext, für eine Datei oder einen Befehl lohnt er sich nicht.
- Ein Auftrag nennt Ziel, Dateien, Grenzen und Fertig-Kriterium. Der Subagent kennt das Gespräch nicht.
- Höchstens zwei `umsetzer` je Auftrag, verwandte Dateien in einem Paket.
- Unabhängige Suchen parallel starten. Nie zwei `umsetzer` auf denselben Dateien.
- Befunde des `reviewer` vor dem Beheben am Code nachprüfen. Höchstens zwei Review-Runden.
- Im Browser zuerst `read_page` oder `get_page_text`, Screenshots nur für das Aussehen.

## Verbrauch
Jeder Schritt liest das ganze Gespräch neu. Deshalb:
- Große Phasen in Teile mit eigenem Commit zerlegen, nach jedem Teil `handoff` und `/clear` empfehlen.
- Befehle bündeln, Ausgaben kürzen (`tail`, `grep`), nur nötige Zeilen lesen.
- Beim Entwickeln nur den betroffenen Browser-Test starten, alle erst vor dem Commit.
- `docs/STATUS.md` unter 4.500 Zeichen halten, Erledigtes streichen.

## Fertig heißt
Der Stop-Hook prüft Typen, Lint und Tests, sobald sich Code geändert hat. Vorher nicht selbst noch einmal alles laufen lassen. Alte Lint-Fehler stehen in `eslint-suppressions.json`; neue beheben, nicht dort eintragen.

## Antwortstil
- Kurze Prosa übernimmt das Plugin Caveman. Bei Entscheidungen, Risiken und Fehlerursachen trotzdem in ganzen Sätzen erklären.
- Unveränderten Code nicht erneut ausgeben.

## Compact instructions
Beim Zusammenfassen behalten: aktuelle Aufgabe, geänderte Dateien, offene Fehler mit Datei:Zeile, getroffene Entscheidungen. Verwerfen: vollständige Tool-Ausgaben und bereits gelöste Irrwege.

## Projektstand
- docs/STATUS.md wird beim Sitzungsstart automatisch geladen. Ab ~70 % Kontext meldet sich der Kontext-Wächter: dann `handoff`, danach `/clear`.
