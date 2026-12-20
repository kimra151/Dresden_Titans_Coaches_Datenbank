# 0004 – Anmeldung mit Clerk
Status: angenommen
Datum: 2026-12-12

## Kontext
Die App braucht Login, Sitzungen, vier Rollen, Routenschutz und Passwort-Reset. Zur Wahl standen Clerk und NextAuth.js. Clerk war schon angelegt (Login-Seiten, `clerkId` im Schema, Webhook, Admin-Aktionen), aber wirkungslos: Proxy und Webhook lagen am falschen Ort, und Playlists, Trainingspläne und Uploads nutzten einen festen Test-User.

## Entscheidung
Clerk. Passwort-Reset, Einladungen, Sperren und das Beenden von Sitzungen sind enthalten. Mit NextAuth.js müssten wir Passwörter, Reset-Mails und Einladungen selbst bauen und absichern.

- `proxy.ts` schützt alle Seiten außer Login, Registrierung und Webhook.
- Jede Server Action prüft zusätzlich selbst mit `requireUser()` aus `features/auth/auth.ts`.
- Rollen und Rechte stehen in `features/auth/roles.ts`. Maßgeblich ist `publicMetadata.role` in Clerk; der Webhook überträgt sie in die Datenbank, gegen die der Server prüft.
- Das Team steht nur in den Clerk-Metadaten. Coaches ändern es selbst im Profil, also keine Rechte daran knüpfen.
- Die Benachrichtigungs-Einstellungen stehen in `privateMetadata.notifications`; ohne Eintrag sind sie an.
- Die eigene Rolle zeigt das Profil nur an; ändern können sie nur Admins.

## Folgen (inkl. was wir dafür aufgeben)
- Abhängigkeit von einem externen Dienst; Nutzerdaten liegen auch bei Clerk (Datenschutz und Auftragsverarbeitung klären).
- Rollen nicht direkt in der Datenbank ändern: Das nächste Webhook-Ereignis überschreibt sie.
- Wird ein User in Clerk gelöscht, löscht der Webhook ihn samt seinen Drills, Playlists und Plänen. Zum Aussperren daher „Sperren“ nutzen.

## Wann neu bewerten
Wenn Kosten oder Datenschutz gegen Clerk sprechen.
