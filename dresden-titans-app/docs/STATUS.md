## Stand (2026-12-17)

Alle Karten bis auf Epic 7 sind umgesetzt und auf `main`. Epic 7 (mobil) liegt auf `epic-7-mobile`, nicht gepusht: Phasen 2, 3a bis 3c und 4 sind committet. Geprüft wurde nur mit Testdaten und nachgestelltem Login, nie mit echter Datenbank, echtem Clerk, Safari oder echtem Handy. Einzelheiten, Messungen und Prüfliste: `docs/KARTEN.md`.

## In Arbeit

- **Umbau: U0 bis U5 fertig.** U0 in `bb37c31`; U1 `resources` (54b16b2), U2 `profile` (3339361), U3 `auth` (47c46c9), U4 `practice-plans` (b75f67f), U5 `playlists` verschoben (8 Dateien nach `features/playlists/`), check.sh grün, noch nicht committet und Seiten `/playlists` nicht im Browser geprüft. U4 im Browser (Testumgebung) nur `/practice-plans` und `/practice-plans/new` geprüft; Monat/Liste, Detail, Drill-Picker, PDF, Duplizieren offen. `package.json` `test` steht noch auf `test-waehrend-umbau`. Nächster Schritt: U5 committen, dann U6 `admin`, danach drills, shell, shared, U10 (Prompts: `.claude/vorschlag/PROMPTS.md`). Nach jeder Gruppe Dev-Server starten und betroffene Seiten öffnen; für U1 bis U3 noch nicht geschehen.
- **Vor U-shared beachten**: `.claude/scripts/testumgebung.sh:47` mappt `@/lib/mail` auf den Stub, nach dem Umzug `@/shared/lib/mail`. `.claude/testumgebung/stub/mail.ts` importiert `../../lib/mail` (schon jetzt falscher Pfad).

- Claude-Setup sparsam eingestellt (außerhalb von Git): Sonnet Standard, Fenster 160.000, 20 Skills aus in `.claude/settings.local.json` und `~/.claude/settings.json`. Die App hat solche Werte einmal zurückgesetzt: nach `/clear` mit `claude -p "/context"` prüfen. Opus-Regel in `.claude/rules/claude-workflow.md` ist noch nicht committet.
- **Epic 7, Phase 4 (Tablet) und Phase 5 (Desktop) sind fertig und committet** (227ad0c, 8e4e2cc). Phase 5: `page-container` ab 1536 px 1800 px breit, vier Spalten bei Drills, Playlists, Resources, Plänen (`2xl:grid-cols-4`). E2E 16/16 grün, 2560×1440 angesehen, 1536 bis 1900 px mit eingeklappter Sidebar nicht.
- **Epic 7 Phase 6 fertig** (Review, E2E 41/41 und check.sh gegen `test-prod` grün, REPORT.md, ADR 0009, ADR-0008-Nachtrag, `entwuerfe/` gelöscht). Lighthouse nur nachher gemessen (`/drills` 90, `/drills/d1` 86), Vorher von `main` fehlt. Epic 7 ist nicht gepusht.
- Der Nutzer wollte nach 3b am echten Handy testen, das steht noch aus.
- Nur die Testumgebung nutzen (Server `test`, Port 3100), nie `.env`.

## Beim Nutzer

- **Echte Datenbank migrieren**, bis dahin schlagen Drill-Abfragen und Review-Board fehl: Backup, einmalig `pnpm exec prisma migrate resolve --applied 0_init` (entfällt bei leerer Datenbank), `pnpm db:deploy`, Dev-Server neu starten, Prüfliste in `docs/KARTEN.md`. Die Migrationen löschen `preWorkout`, `customPurpose`, `customConstraints`, `allowedUploadFormats` und `emailTemplateInvite` ersatzlos. `mistakeError`/`mistakeFix` ziehen nach `Mistake` um, `adminNotes` nach `DrillReview`. Offen: Macht das Claude oder der Nutzer?
- Resend nach `docs/EMAIL.md`, R2 nach `docs/R2.md` einrichten, danach echte Mail und echten Upload prüfen. `/profile` testen, `docs/PRODUCT.md` gegenlesen.
- Clerk: Registrierung „Restricted“; erster Admin mit Public metadata `{"role": "ADMIN"}` vor dem ersten Login; Webhook mit `user.created`, `user.updated`, `user.deleted`. `CLERK_WEBHOOK_SIGNING_SECRET` fehlte in `.env`, `NEXT_PUBLIC_URL` prüfen.

## Noch ungeprüft

- Karten 10.4 bis 10.6 mit echten Diensten, CSV in Excel, Docker-Build, CI (`../.github/workflows/check.yml`, noch nie gelaufen, pnpm muss 9.15.2 sein).
- Hydration-Abweichung auf `/drills`, Ursache unbekannt (`docs/responsive/MESSUNG.md`). Kann `features/resources/components/fresh.ts` seit Next 16.5.1 wegfallen?
- `DatePicker` und `Combobox` aus `components/ui/` sind noch in keiner Ansicht benutzt.

## Entscheidungen nötig

- Mobil: Plus in der Top-Bar auf Plänen und Playlists ausblenden? „Verwaltung“ und „Admin“ angleichen? Desktop-Sidebar an `docs/DESIGN.md` angleichen? Nachfrage bei ungesendeten Eingaben im Einreichen-Dialog? Thema, Spieler, Felder und Hallenzeit auch im „Ablauf“ zeigen?
- Startseite: echte Daten für Playlisten, neue Übungen und „Weiterlernen“?
- Review-Entscheidungen im Feed des Dashboards (`features/admin/admin-dashboard.ts`)? Saisonbeginn für „Diese Saison“ in der Auswertung?
- Coaches wählen ihr Team selbst, „Team“ ist also kein strenger Schutz. Nur durch Admins ändern lassen?
- Untertitel-Feld mit Upload für Drills (Migration nötig)?
- Nicht bestätigte Abweichungen von den Karten: Liste in `docs/KARTEN.md`.

## Bekannte Probleme

Stehen in `docs/PROBLEME.md`, vor jeder Fehlersuche dort nachsehen.
