---
name: handoff
description: Schreibt den Arbeitsstand (auch automatisch, wenn der Kontext-Wächter es verlangt) nach docs/STATUS.md, damit die nächste Sitzung mit /clear frisch starten kann, ohne Kontext zu verlieren.
---

Aktualisiere docs/STATUS.md (ersetzen, nicht anhängen; max. ~40 Zeilen):

## Stand (Datum)
- Was in dieser Sitzung fertig wurde (mit Commit-Hashes, falls vorhanden)
## In Arbeit
- Was angefangen ist, wo genau (Datei:Zeile), nächster konkreter Schritt
## Offen / Entscheidungen nötig
## Bekannte Probleme
- Nur der Verweis auf docs/PROBLEME.md. Neue Probleme dort eintragen, behobene dort löschen.

Erledigtes nicht sammeln: Es steht in Git, Details je Karte in docs/KARTEN.md.

Danach dem Nutzer in einem Satz sagen: „Stand gesichert – bitte jetzt /clear eingeben, die neue Sitzung lädt den Überblick automatisch.“

Ausnahme: Hat der Kontext-Wächter mitten in einem Auftrag zum Sichern aufgefordert, diesen Satz weglassen und am Auftrag weiterarbeiten. /clear erst in der Abschlussantwort empfehlen.
