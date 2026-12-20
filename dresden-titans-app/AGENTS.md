<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Struktur-Regeln
- `app/` enthält nur Routen (page, layout, loading, route) und ruft Features auf.
- Feature-Code nach `features/<domäne>/`: `components/`, `actions/` (Server-Actions mit "use server"), Logik als `.ts` direkt im Ordner, Tests (`*.test.ts`) neben der getesteten Datei. Keine `index.ts`-Sammelexporte.
- Basis-Code ohne Fachlogik nach `shared/` (lib, hooks, actions). `shared/` und `components/ui/` importieren nie aus `features/` (ESLint prüft das).
- Prisma-Modelle nach Domäne in `prisma/models/<domäne>.prisma`; Felder mit `///` beschreiben.
- Dateien über 400 Zeilen beim Anfassen nach Verantwortung aufteilen, nicht nach Zeilenzahl. Was immer zusammen geändert wird, bleibt zusammen. Über 800 Zeilen blockiert `check.sh`.
- Große Dateien gezielt lesen (Suche + Zeilenbereich), nicht komplett.
- Lange Testläufe und Fehlersuche in Testausgaben an den Subagenten `test-runner` geben.
