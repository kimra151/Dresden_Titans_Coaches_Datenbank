## Stand (2026-12-14)
Alle Karten sind committet (`main`, 8800a28). Danach aufgeräumt: ungenutzte Testseiten und Altlasten entfernt. `tsc` 0 Fehler, 68 Tests grün, `next build` lief in einer Testkopie durch. Geprüft wurde nur mit Wegwerf-Datenbank oder Beispieldaten und nachgestelltem Login, nie mit echter Datenbank, echtem Clerk, Safari oder echtem Handy.
- **Setup überarbeitet (c201f9c)**: feste Testumgebung, Kontext-Wächter misst wieder, `check.sh` kürzt Fehler. `setup-plugins.sh` bietet superpowers noch an.
- **Zuletzt fertig: Karte 10.4 Review-Queue.** Board auf `/admin/reviews`, „Änderungen anfordern“, Coach überarbeitet im Profil und reicht erneut ein, Notizen und Verlauf in `DrillReview`, E-Mails über Resend (`lib/mail.ts`). Speichern in `/admin/settings` repariert. Nicht geprüft: echter Versand, neues Video beim Überarbeiten (braucht R2).
- **Umgesetzt**: Karten 2.1, 2.2, 3.1 bis 3.10, 4.1 bis 4.3, 5.1 bis 5.4, 6.1, 6.2, 10.1 bis 10.4, dazu Playlists teilen und Favoriten.
- **Details je Karte, Testumgebung, Messungen und Prüfliste stehen in `docs/KARTEN.md`.** Vor Änderungen an einer Karte dort nachsehen.
## In Arbeit
- **Setup, zweite Runde (nicht committet)**: Node 24 überall (`.nvmrc`, `package.json`, `Dockerfile`, pnpm 9.15.2 fest), Browser-Tests `e2e/ablauf.e2e.ts` mit `playwright-core` (`pnpm test:e2e`, 9 grün, zwei eingebaute Fehler gefunden), CI `../.github/workflows/check.yml` und `../.github/dependabot.yml` (Schritte in frischer Kopie grün, auf GitHub noch nie gelaufen), Wächter-Modus `tool` in `context_guard.py`. Vom `reviewer` geprüft, Befunde behoben. Offen: Commit und Push, dann ersten Lauf auf GitHub ansehen (pnpm muss 9.15.2 sein). Docker-Build ungeprüft.
- `.claude/settings.json` ist vom Nutzer ergänzt (Wächter-Hook `tool`, Nachfrage bei `git … --output` und `--no-index`). Noch nicht in einer echten Sitzung beobachtet.
- **Hänger beim Neuladen suchen** (vom Nutzer beauftragt, mitten in der Messung unterbrochen, dafür nichts am Code geändert). Verdacht, nicht bewiesen: das Vorladen der Links in `components/Sidebar.tsx` zusammen mit `Suspense`. Nächster Schritt: auf `/drills?level=NBBL` je 100 Klicks messen für Ausgang, Sidebar ohne Vorladen und Next 16.5.1, danach die kleinste wirksame Änderung einbauen.
- **Die echte Datenbank ist noch nicht migriert**, bis dahin schlagen Drill-Abfragen und das Review-Board fehl. Schritte: Backup, einmalig `pnpm exec prisma migrate resolve --applied 0_init` (entfällt bei leerer Datenbank), `pnpm db:deploy`, Dev-Server neu starten, dann die Prüfliste in `docs/KARTEN.md`.
- **Beim Nutzer**: Resend nach `docs/EMAIL.md` einrichten (danach echte Mail prüfen), R2 nach `docs/R2.md` (danach echter Upload), `/profile` testen (Karte 2.2).
- In Clerk einzustellen: Registrierung „Restricted“; erster Admin mit Public metadata `{"role": "ADMIN"}`, am besten vor dem ersten Login; Webhook mit `user.created`, `user.updated`, `user.deleted`. `CLERK_WEBHOOK_SIGNING_SECRET` fehlte in `.env`, `NEXT_PUBLIC_URL` prüfen.
## Offen / Entscheidungen nötig
- **Zuletzt gefragt, unbeantwortet**: Die wirkungslosen Felder aus `/admin/settings` entfernen? Wartungsmodus, Banner, Uploadgröße, Formate und Einladungsvorlage werden gespeichert, aber nirgends gelesen. Empfehlung: entfernen.
- Migriert Claude die Datenbank aus `.env` (mit Backup) oder der Nutzer? Die Migrationen löschen `preWorkout`, `customPurpose` und `customConstraints` ersatzlos. `mistakeError`/`mistakeFix` ziehen nach `Mistake` um, `adminNotes` nach `DrillReview`.
- Sollen Review-Entscheidungen im Feed des Dashboards stehen (`lib/admin-dashboard.ts`)?
- `AdminAnalytics` (CSV, PDF) einbinden oder löschen? Vor dem Einbinden beheben: Top-Drills ignorieren den Zeitraum.
- Coaches wählen ihr Team im Profil selbst, „Team“ ist also kein strenger Schutz. Soll das nur ein Admin dürfen?
- Untertitel-Feld mit Upload für Drills (Migration nötig)? Abgeschaltete Kategorien auch aus der FilterBar ausblenden?
- Abweichungen von den Karten, die der Nutzer nicht bestätigt hat: Liste in `docs/KARTEN.md`.
## Bekannte Probleme
Stehen in `docs/PROBLEME.md`, vor jeder Fehlersuche dort nachsehen.
