## Stand (2026-12-20)

Alle Karten bis auf Epic 7 sind umgesetzt und auf `main`. Epic 7 (mobil) liegt auf `epic-7-mobile`, nicht gepusht: Phasen 2, 3a bis 3c und 4 sind committet. Geprüft wurde nur mit Testdaten und nachgestelltem Login, nie mit echter Datenbank, echtem Clerk, Safari oder echtem Handy. Einzelheiten, Messungen und Prüfliste: `docs/KARTEN.md`.

## In Arbeit

- **Umbau: U0 bis U10 fertig, alles committet bis U9; U10 (domains.json, Regeln, AGENTS.md, ARCHITECTURE.md, `umzug-plan.json` gelöscht, `package.json` test) ist NOCH NICHT committet.** Klick-Test im Browser steht aus (Navigation, Filter, Einreichen-Dialog mit Upload).
- **Phase 2 (PROMPTS.md) umgesetzt, nicht committet, check.sh grün:** `SubmitContentModal.tsx` 843 → 356 Zeilen, neu `SubmitContentFields.tsx` (136), `SubmitContentSteps.tsx` (278), `SubmitContentVideoField.tsx` (87), alle in `features/drills/components/`. Pfad und Export des Modals unverändert. Von Hand prüfen: Einreichen (3 Schritte, Video wählen, Vorschau, Fokus nach „Weiter“) und Überarbeiten über `ReviseDrillButton`.
- **Phase 3, nicht committet, check.sh grün:** `PlaylistDetailView` (662 → 343, plus `PlaylistDrillList`, `PlaylistEditForm`), `FilterBar` (613 → 350, plus `FilterBarParts`, `FilterBarPanels`), `actions/drills.ts` (509 → 16, nur Re-Exports ohne "use server"; Actions in `drills-read.ts` 255 und `drills-write.ts` 217, Helfer `drill-action-helpers.ts`). `AdminContentTable` (442) bleibt: eine Komponente mit Render-Closures am State, nicht sauber trennbar. Produktionsbuild (test-prod, Testumgebung) läuft: Kompilierung, TypeScript und `/drills/d1` ok, Re-Exports als Server-Actions funktionieren. Klick-Test von `setFavorite`, `createDrill`, `deleteDrill` fehlt. Der Test-Server auf 3100 läuft noch im Prod-Modus. Von Hand prüfen: Playlist-Detail (bearbeiten, umsortieren, entfernen), Filterleiste (Suche, Kategorien, Level, Favoriten, Presets, Sheet am Handy), Drill-Actions (anlegen, überarbeiten, Liste, Favorit, Ansichten, löschen).

- Claude-Setup sparsam eingestellt (außerhalb von Git): Sonnet Standard, Fenster 160.000, 20 Skills aus in `.claude/settings.local.json` und `~/.claude/settings.json`. Die App hat solche Werte einmal zurückgesetzt: nach `/clear` mit `claude -p "/context"` prüfen. Opus-Regel in `.claude/rules/claude-workflow.md` ist noch nicht committet.
- Epic 7 Phase 2 bis 6 fertig und committet (Details: `docs/responsive/REPORT.md`). Lighthouse nur nachher gemessen, Vorher von `main` fehlt. Nicht gepusht.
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
