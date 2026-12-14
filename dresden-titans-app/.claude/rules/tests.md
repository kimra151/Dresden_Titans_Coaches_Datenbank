---
paths:
  - "**/*.test.*"
---

# Regeln für Tests
- Tests liegen neben der Logik als `lib/<thema>.test.ts`. Nur dort sucht `pnpm test`, Unterordner werden nicht gefunden.
- `node:test` und `node:assert`, kein weiteres Testpaket.
- Neue Logik bekommt einen Test, der vor dem Fix rot war.
- Keine echten Netzwerk- oder Datenbankaufrufe. Beispieldaten stehen direkt im Test.
- Tests nicht abschwächen oder löschen, um sie grün zu bekommen. Wenn ein Test falsch ist: sagen, warum.
