---
paths:
  - "**/*.test.*"
  - "e2e/**"
---

# Regeln für Tests
- Tests liegen neben der Logik als `<datei>.test.ts` neben der Logik in `features/<domäne>/` oder `shared/`. `pnpm test` sucht dort (Unterordner eingeschlossen).
- `node:test` und `node:assert`, kein weiteres Testpaket.
- Neue Logik bekommt einen Test, der vor dem Fix rot war.
- Keine echten Netzwerk- oder Datenbankaufrufe. Beispieldaten stehen direkt im Test.
- Tests nicht abschwächen oder löschen, um sie grün zu bekommen. Wenn ein Test falsch ist: sagen, warum.

## Browser-Tests
- `e2e/*.e2e.ts`, ebenfalls mit `node:test`. `playwright-core` steuert nur das installierte Chrome und bleibt auf `e2e/` beschränkt.
- Nur gegen die Testumgebung: `bash .claude/scripts/testumgebung.sh`, Server `test` starten, dann `pnpm test:e2e`. Läuft nicht im Stop-Hook und nicht auf GitHub.
- Ausführen nach Änderungen an Login, Rollen oder Review und nach Updates von Next oder Prisma. Clerk und `proxy.ts` sind hier Attrappen oder fehlen, den echten Login von Hand prüfen.
