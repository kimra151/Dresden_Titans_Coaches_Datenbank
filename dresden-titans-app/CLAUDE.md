@AGENTS.md

# Coaches Vault

## Befehle
- Nur `pnpm`, nie `npm` oder `yarn`.
- Einzelner Test: `pnpm exec tsx --test lib/roles.test.ts`. Alle: `pnpm test`.
- Typen, Lint und Tests zusammen: `bash .claude/scripts/check.sh --force`
- `pnpm lint` meldet alte Warnungen und schlägt deshalb immer fehl. Maßgeblich ist `check.sh`.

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
