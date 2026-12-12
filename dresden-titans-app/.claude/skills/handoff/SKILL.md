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

Danach dem Nutzer in einem Satz sagen: „Stand gesichert – bitte jetzt /clear eingeben, die neue Sitzung lädt den Überblick automatisch.“
