---
name: adr
description: Hält eine Architektur- oder Werkzeugentscheidung als ADR in docs/decisions/ fest. Nutzen, wenn eine Entscheidung getroffen wurde, die später jemand verstehen muss.
---

1. Nächste freie Nummer in docs/decisions/ bestimmen (NNNN-kurzer-titel.md).
2. Datei nach diesem Muster anlegen, knapp und auf Deutsch:

   # NNNN – Titel
   Status: angenommen | ersetzt durch NNNN
   Datum: JJJJ-MM-TT
   ## Kontext
   ## Entscheidung
   ## Folgen (inkl. was wir dafür aufgeben)
   ## Wann neu bewerten

3. Ersetzt sie eine ältere ADR, deren Status anpassen.
4. Falls die Entscheidung eine Regel für Claude ergibt: eine Zeile in CLAUDE.md oder eine Datei in .claude/rules/ vorschlagen, nicht stillschweigend anlegen.
