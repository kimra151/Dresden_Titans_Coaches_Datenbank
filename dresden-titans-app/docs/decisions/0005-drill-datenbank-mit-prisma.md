# 0005 – Drill-Datenbank: Prisma, Arrays, Trigram-Suche
Status: angenommen, Abschnitt Suche ergänzt durch 0006
Datum: 2026-12-12

## Kontext
Karte 3.1 verlangt das Schema für Drills samt eigener Tabellen für Schritte und Key Points und einer tsvector-Suche. Zu klären war auch, ob Prisma das richtige Werkzeug ist. Gemessen wurde auf einem lokalen Postgres 14 mit 5.000 bis 100.000 Test-Drills.

## Entscheidung
- **Prisma 6 bleibt.** Alle Server Actions nutzen es bereits. Drizzle wäre schlanker, aber die Datenbankabfragen dauern hier nur wenige Millisekunden und die Bibliothek ist zusätzlich gecacht. Ein Umbau brächte keinen spürbaren Gewinn.
- **Schritte und Key Points bleiben `String[]`** (`execution`, `keyPoints`). Sie werden immer komplett mit dem Drill geladen. In reinem SQL dauerte das mit Arrays 0,16 ms, mit zwei zusätzlichen Tabellen 0,50 ms.
- **`Mistake` und `Tag`/`DrillTag` sind eigene Tabellen**, weil ein Fehler aus zwei Feldern besteht und Tags von vielen Drills geteilt werden.
- **Suche über Trigram-Indizes (`pg_trgm`) statt tsvector.** Deutsche Wortzusammensetzungen und halb getippte Wörter findet tsvector nicht: „korb“ fand keinen „Korbleger“, „dribb“ kein „Dribbling“. Trigram beschleunigt das normale `contains`, ohne eigenes SQL.
- **Änderungen am Schema laufen ab jetzt über `prisma/migrations`**, nicht mehr über `db push`.

## Folgen (inkl. was wir dafür aufgeben)
- Keine Sortierung nach Relevanz und keine Wortstämme: „Würfe“ findet „Wurf“ nicht.
- Einzelne Schritte haben keine ID, lassen sich also nicht einzeln verlinken oder kommentieren.
- Bei wenigen tausend Drills liest Postgres lieber die ganze Tabelle (rund 4 ms). Der Suchindex greift erst bei größeren Mengen (bei 20.000: 0,2 ms statt 39 ms).

## Wann neu bewerten
Wenn Schritte eigene Bilder oder Zeitmarken bekommen (dann Tabelle), oder wenn nach Relevanz sortiert werden soll (dann tsvector zusätzlich).
