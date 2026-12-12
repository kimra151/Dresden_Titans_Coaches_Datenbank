---
name: projektkarte
description: Liefert die Struktur des Projekts aus docs/ARCHITECTURE.md, bevor Code durchsucht wird. Nutzen am Anfang einer Aufgabe oder wenn unklar ist, wo etwas liegt. Erstellt oder aktualisiert die Karte, wenn sie fehlt oder veraltet ist.
---

## Lesen (Normalfall)
1. docs/ARCHITECTURE.md lesen und nur die für die Aufgabe relevanten Stellen gezielt öffnen.
2. Steht dort etwas nachweislich Falsches (Datei existiert nicht mehr, Modul umbenannt): Abschnitt "Aktualisieren" ausführen.

## Aktualisieren (nur wenn Karte fehlt/veraltet oder der Nutzer es verlangt)
Den Subagent `scout` die Struktur sammeln lassen, dann docs/ARCHITECTURE.md neu schreiben, max. ~80 Zeilen:

# Architektur (Stand: Datum, Commit)
## Einstiegspunkte        – Datei → Zweck
## Module                 – Verzeichnis → Verantwortung → wichtigste Dateien
## Datenfluss             – 3–6 Zeilen: Anfrage → … → Antwort
## Externe Abhängigkeiten – Dienst/Bibliothek → wofür
## Wo was hinkommt        – neue Endpunkte, neue Tests, neue Konfiguration

Keine Code-Zitate, nur Pfade und je ein Satz.
