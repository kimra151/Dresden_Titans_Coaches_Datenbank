# Sicherheitsregeln für dieses Repo (wird vom Plugin security-guidance gelesen)
<!-- Nur Hinweise für den Reviewer, keine harte Sperre. Ausführlich: .claude/rules/server-actions.md -->
- Keine Geheimnisse im Code, alles aus Umgebungsvariablen. Nichts davon mit `NEXT_PUBLIC_` beginnen lassen, das landet im Browser.
- Jede Server Action prüft selbst mit `requireUser()`, Admin-Aktionen mit `requireUser("CAN_ADMIN")`. `proxy.ts` schützt Actions nicht.
- Alle Argumente einer Action kommen vom Browser: mit zod prüfen, nie eine User-ID vom Aufrufer übernehmen.
- Besitz gehört in die Abfrage (`where: { id, authorId: user.id }`), Sichtbarkeit nur über `visiblePlaylistWhere` und `VISIBLE_DRILL` (`features/playlists/access.ts`).
- Uploads nur über `createUploadTarget`, gespeicherte Adressen vorher mit `isOwnUpload` prüfen (`shared/lib/r2.ts`).
- E-Mails bleiben reiner Text (`shared/lib/mail.ts`), Titel und Kommentare stammen von Nutzern.
- Rohes SQL nur mit Platzhaltern (`$queryRaw` mit Template oder `Prisma.sql`), nie `$queryRawUnsafe`.
