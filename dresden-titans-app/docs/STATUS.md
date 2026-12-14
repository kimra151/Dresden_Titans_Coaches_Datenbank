## Stand (2026-12-14)
Alles ist **nicht committet** (Branch `main`, letzter Commit b5343e4). `tsc` 0 Fehler, 68 Tests grün, `next build` lief in einer Testkopie durch. Geprüft wurde nur mit Wegwerf-Datenbank oder Beispieldaten und nachgestelltem Login, nie mit echter Datenbank, echtem Clerk, Safari oder echtem Handy.
- **Zuletzt fertig: Karte 10.4 Review-Queue.** Board auf `/admin/reviews`, „Änderungen anfordern“, Coach überarbeitet im Profil und reicht erneut ein, Notizen und Verlauf in `DrillReview`, E-Mails über Resend (`lib/mail.ts`). Speichern in `/admin/settings` repariert. Nicht geprüft: echter Versand, neues Video beim Überarbeiten (braucht R2).
- **Umgesetzt**: Karten 2.1, 2.2, 3.1 bis 3.10, 4.1 bis 4.3, 5.1 bis 5.4, 6.1, 6.2, 10.1 bis 10.4, dazu Playlists teilen und Favoriten.
- **Details je Karte, Aufbau der Testkopie, Messungen und Prüfliste stehen in `docs/KARTEN.md`.** Vor Änderungen an einer Karte dort nachsehen.
- Schema nur über `pnpm db:migrate` ändern, nicht `db push`.
## In Arbeit
- **Keine angefangene Arbeit an Karte 10.4.**
- **Hänger beim Neuladen suchen** (vom Nutzer beauftragt, mitten in der Messung unterbrochen, dafür nichts am Code geändert). Verdacht, nicht bewiesen: das Vorladen der Links in `components/Sidebar.tsx` zusammen mit `Suspense`. Nächster Schritt: auf `/drills?level=NBBL` je 100 Klicks messen für Ausgang, Sidebar ohne Vorladen und Next 16.5.1, danach die kleinste wirksame Änderung einbauen.
- **Die echte Datenbank ist noch nicht migriert**, bis dahin schlagen Drill-Abfragen und das Review-Board fehl. Schritte: Backup, einmalig `pnpm exec prisma migrate resolve --applied 0_init` (entfällt bei leerer Datenbank), `pnpm db:deploy`, Dev-Server neu starten, dann die Prüfliste in `docs/KARTEN.md`.
- **Beim Nutzer**: Resend nach `docs/EMAIL.md` einrichten (danach echte Mail prüfen), R2 nach `docs/R2.md` (danach echter Upload), `/profile` testen (Karte 2.2).
- In Clerk einzustellen: Registrierung „Restricted“; erster Admin mit Public metadata `{"role": "ADMIN"}`, am besten vor dem ersten Login; Webhook mit `user.created`, `user.updated`, `user.deleted`. `CLERK_WEBHOOK_SIGNING_SECRET` fehlte in `.env`, `NEXT_PUBLIC_URL` prüfen.
## Offen / Entscheidungen nötig
- **Zuletzt gefragt, unbeantwortet**: Die wirkungslosen Felder aus `/admin/settings` entfernen? Wartungsmodus, Banner, Uploadgröße, Formate und Einladungsvorlage werden gespeichert, aber nirgends gelesen. Empfehlung: entfernen.
- Alle Karten auf einem neuen Branch committen?
- Migriert Claude die Datenbank aus `.env` (mit Backup) oder der Nutzer? Die Migrationen löschen `preWorkout`, `customPurpose` und `customConstraints` ersatzlos. `mistakeError`/`mistakeFix` ziehen nach `Mistake` um, `adminNotes` nach `DrillReview`.
- Sollen Review-Entscheidungen im Feed des Dashboards stehen (`lib/admin-dashboard.ts`)?
- `AdminAnalytics` (CSV, PDF) einbinden oder löschen? Vor dem Einbinden beheben: Top-Drills ignorieren den Zeitraum.
- Coaches wählen ihr Team im Profil selbst, „Team“ ist also kein strenger Schutz. Soll das nur ein Admin dürfen?
- `.claude/settings.json`: `git diff *` und `git log *` erlauben auch `--output`, womit sich ohne Rückfrage Dateien überschreiben lassen. Enger fassen?
- Untertitel-Feld mit Upload für Drills (Migration nötig)? Abgeschaltete Kategorien auch aus der FilterBar ausblenden?
- Abweichungen von den Karten, die der Nutzer nicht bestätigt hat: Liste in `docs/KARTEN.md`.
## Bekannte Probleme
- **Anzeige hängt nach Neuladen**: Lädt sich `/drills` unter derselben Adresse neu (`refresh()`, `revalidatePath`, `router.refresh()`), bleibt oft der alte Stand stehen, die Daten sind gespeichert. Filterklicks sind nicht betroffen.
- Ohne erreichbare Datenbank antwortet `/admin` mit 500 (`app/admin/layout.tsx`), eine `app/error.tsx` gibt es nicht.
- Scheitert der Mailversand, steht das nur im Server-Log, einen zweiten Versuch gibt es nicht.
- Vorschaubilder werden unverkleinert geladen (`unoptimized`). Scheitert das Speichern eines Drills, bleiben Video und Bild ungenutzt in R2. Das Upload-Limit (5 pro Minute) zählt je Server-Prozess.
- Bisherige Playlists mit „Öffentlich“ oder „Team“ werden mit diesem Stand wirklich für andere sichtbar. Geteilte Playlists: nur die 60 neuesten. `User.team` ist bei bestehenden Usern leer, bis Profil oder Team gespeichert wird.
- Löschen eines Users in Clerk löscht per Webhook auch seine Drills, Playlists und Pläne.
- Noch ohne Oberfläche: Beschreibung, Tags, Entwürfe.
- Lint: 39 alte Fehler stehen in `eslint-suppressions.json`, dazu 36 Warnungen. Der Stop-Hook prüft wieder (ADR 0007). `package-lock.json` ist veraltet, gepflegt ist `pnpm-lock.yaml`. `überuscht.md` ist bei Auth und Build überholt.
