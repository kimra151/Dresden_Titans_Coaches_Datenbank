---
paths:
  - "prisma/**/*"
  - "shared/actions/**"
  - "features/**/actions/**"
---

# Regeln für Datenbank und Migrationen
- Schema ändern, dann `pnpm db:migrate`. Nie `prisma db push`, nie eine vorhandene Migration bearbeiten.
- Migrationen nur gegen eine Wegwerf-Datenbank ausführen. Gegen die Datenbank aus `.env` nur nach Rückfrage und mit Backup.
- Das erzeugte SQL lesen. Löscht es Spalten oder Daten: vorher sagen, was verloren geht, und Daten im selben Schritt umziehen.
- Der Ausdruck der generierten Spalte `Drill.searchVector` steht nur in der Migration `20261213200000_volltextsuche`, nicht im Schema (ADR 0006). Prüfen, dass eine neue Migration ihn nicht entfernt.
