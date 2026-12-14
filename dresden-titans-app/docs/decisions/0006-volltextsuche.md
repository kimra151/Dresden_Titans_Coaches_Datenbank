# 0006 – Volltextsuche: tsvector zusätzlich zu Trigram
Status: angenommen
Datum: 2026-12-13

## Kontext
Karte 6.1 verlangt eine tsvector-Suche mit Sortierung nach Relevanz. 0005 hatte sich für Trigram entschieden, weil tsvector keine Wortteile findet („wurf“ in „Sprungwurf“), und nannte Relevanz als Anlass, neu zu bewerten.

## Entscheidung
- **Beides zusammen.** Ein Wort gilt als gefunden, wenn der Wortstamm passt (tsvector, „Würfe“ findet „Wurf“) oder das Wort bzw. sein Stamm als Teil in Titel, Ziel oder Beschreibung steht (Trigram). Alle Suchwörter müssen vorkommen, Füllwörter wie „aus der“ werden übergangen.
- **Generierte Spalte `searchVector`**: Postgres hält sie selbst aktuell, kein Trigger und kein Code nötig. Gewichtung: Titel, Ziel, Beschreibung, dann Ablauf, Key Points und Vorgaben.
- **Eigenes SQL liefert nur die sortierten IDs**, alle übrigen Filter bleiben in Prisma und damit an einer Stelle.
- **Markierung in JavaScript** statt `ts_headline`: Das kennt keine Wortteile und liefert HTML, das man erst absichern müsste.
- **Letzte Suchen im Browser** (localStorage), ohne Tabelle.

## Folgen (inkl. was wir dafür aufgeben)
- In Ablauf, Key Points und Vorgaben zählen nur ganze Wörter und ihre Stämme, keine Wortteile.
- Tippfehler werden nicht ausgeglichen. Tags und typische Fehler sind nicht durchsucht, sie liegen in eigenen Tabellen.
- Die Suche holt alle Treffer-IDs. Bei 5.000 Drills dauert das lokal unter 10 ms.
- Der Suchverlauf gilt je Gerät, nicht je Account.

## Wann neu bewerten
Bei mehreren zehntausend Drills (dann in SQL blättern), oder wenn Tags eine Oberfläche bekommen (dann mitdurchsuchen).
