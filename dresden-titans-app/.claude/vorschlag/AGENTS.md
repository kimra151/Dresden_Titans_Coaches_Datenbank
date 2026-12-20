# Coaches Vault

## Befehle
- Nur `pnpm`, nie `npm` oder `yarn`.
- Einzelner Test: `pnpm exec tsx --test features/auth/roles.test.ts`. Alle: `pnpm test`.
- Typen, Lint, Tests, Karte und Dateigrößen zusammen: `bash .claude/scripts/check.sh --force`
- `pnpm lint` meldet alte Warnungen und schlägt deshalb immer fehl. Maßgeblich ist `check.sh`.
- Domäne einer Datei: `pnpm map:wo <datei>`. Dateien, Nachbarn, Prisma-Modelle und Tests einer Domäne: `pnpm map <domäne>` (drills, playlists, practice-plans, resources, profile, admin, auth, shell, shared).
- Vor Änderungen an bestehenden Dateien: `pnpm cochange <datei>`; Partner mit „KEIN Import“ mitprüfen.
- Nach neuen oder verschobenen Dateien: `pnpm map:build`.

## Struktur-Regeln
- `app/` enthält nur Routen (page, layout, loading, route) und ruft Features auf.
- Feature-Code nach `features/<domäne>/`: `components/`, `actions/` (Server-Actions mit "use server"), Logik als `.ts` direkt im Ordner, Tests (`*.test.ts`) neben der getesteten Datei. Keine `index.ts`-Sammelexporte.
- Basis-Code ohne Fachlogik nach `shared/` (lib, hooks, actions). `shared/` und `components/ui/` importieren nie aus `features/` (ESLint prüft das).
- Prisma-Modelle nach Domäne in `prisma/models/<domäne>.prisma`; Felder mit `///` beschreiben.
- Dateien über 400 Zeilen beim Anfassen nach Verantwortung aufteilen, nicht nach Zeilenzahl. Was immer zusammen geändert wird, bleibt zusammen. Über 800 Zeilen blockiert `check.sh`.
- Große Dateien gezielt lesen (Suche + Zeilenbereich), nicht komplett.
- Lange Testläufe und Fehlersuche in Testausgaben an den Subagenten `test-runner` geben.

## Stolperfallen
- Schema nur über `pnpm db:migrate` ändern, nie `prisma db push`.
- `DATABASE_URL` in `.env` kann die echte Datenbank sein. Befehle, die sie verändern, nur nach Rückfrage.
- Fehler aus `.next/dev/types` nach dem Löschen einer Seite sind veraltete Dateien: Dev-Server stoppen, Ordner löschen.
- Texte der Oberfläche, Kommentare und Doku auf Deutsch.

## Nachschlagen, nur bei Bedarf
- Wo liegt was: `docs/ARCHITECTURE.md`
- Bekannte Probleme, vor jeder Fehlersuche: `docs/PROBLEME.md`
- Details je Karte, vor Änderungen daran: `docs/KARTEN.md`
- Gründe für Entscheidungen: `docs/decisions/`
<!-- BEGIN:nextjs-agent-rules -->
<!-- (unverändert lassen, wird von Next.js verwaltet) -->
<!-- END:nextjs-agent-rules -->
