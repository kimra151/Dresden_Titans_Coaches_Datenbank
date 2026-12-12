# 0002 – Sparen ab Tag 1, ohne Qualitätsverlust

Status: angenommen (ergänzt 0001; Caveman-Teil ersetzt durch 0003)
Datum: 2026-12-12

## Kontext
Ziel: von Anfang an weniger Tokens, Qualität gleich oder besser. 0001 hatte alle Plugins auf „später, nach Messung“ geschoben.

## Entscheidung
Ab Tag 1 aktiv, weil jede Komponente entweder Information verlustfrei verdichtet oder Claude zusätzlich prüfen lässt:
1. LSP-Plugin (offiziell, Anthropic) – Symbolsuche statt Dateien lesen; Typfehler direkt nach jeder Änderung. Spart Reads UND erhöht Qualität.
2. kompactor auf Stufe 2 „Quality“ (.kompactor.json) – blendet bestandene Tests und Rauschen aus, behält Fehler, eigene Stack-Frames, Zusammenfassungen; Rohdaten per `kompactor show <id>` abrufbar.
3. Subagents `test-runner` (Haiku) und `scout` (Haiku) – laute Ausgaben bleiben aus dem Hauptkontext.
4. Skill `projektkarte` – Claude liest eine 80-Zeilen-Karte statt das Repo zu erkunden.
5. Antwortstil + Compact instructions in CLAUDE.md – kürzere Antworten, aber ausführlich bei Entscheidungen und Fehlerursachen.
6. Stop-Hook mit .claude/scripts/check.sh – verhindert teure Nachbesserungsrunden.

Bewusst NICHT:
- Caveman: kompactor bringt ab Stufe 2 schon eigene Antwortregeln mit; Caveman wäre doppelt und macht Erklärungen schwerer lesbar.
- trueline-mcp: überschneidet sich mit kompactors Bereichs-Lesen und blockiert das eingebaute Edit.
- kompactor-Stufe ≥ 3: kürzt Bibliotheks-Stack-Frames und fügt Code-Regeln hinzu – erst nach Messung.
- Teamweites autoUpdate für Drittanbieter-Plugins.

## Folgen
- Plugins liegen im Benutzer-Scope; jedes Teammitglied führt .claude/scripts/setup-plugins.sh selbst aus.
- kompactor ändert autoCompactWindow, Statuszeile und Shell-Prefix → bei seltsamem Verhalten zuerst `/kompactor stop` testen.

## Wann neu bewerten
Nach 2 Wochen /usage-Vergleich: Wenn Tool-Ausgaben weiter dominieren → kompactor Stufe 3 testen. Wenn Antworten zu lang → Antwortstil schärfen, nicht Caveman.
