---
paths:
  - "tests/**/*"
  - "**/*.test.*"
  - "**/*_test.*"
---

# Regeln für Tests
<!-- Beispiel einer pfadgebundenen Regel: lädt nur, wenn Claude Testdateien anfasst. -->
- Neue Logik bekommt einen Test, der vor dem Fix rot war.
- Keine echten Netzwerkaufrufe in Unit-Tests; Fixtures liegen in tests/fixtures/.
- Tests nicht abschwächen oder löschen, um sie grün zu bekommen. Wenn ein Test falsch ist: sagen, warum.
