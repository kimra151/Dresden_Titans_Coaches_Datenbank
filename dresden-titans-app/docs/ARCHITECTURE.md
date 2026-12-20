# Architektur (Stand: 2026-12-14, nach 8800a28)

Coaches Vault: interne Video-Datenbank und Trainingsplaner der Dresden Titans. Next.js 16 (App Router), React 19, Prisma/PostgreSQL, Clerk, Cloudflare R2, Tailwind.

## Einstiegspunkte
- `proxy.ts` – schützt alle Seiten, öffentlich sind nur Login, Registrierung und Clerk-Webhook
- `app/layout.tsx` + `features/shell/components/AppShell.tsx` – Rahmen mit `Sidebar` (ab 768 px), `BottomNav` (Handy), `Header` und dem Formular zum Einreichen. Alle Menüpunkte stehen in `features/shell/navigation.ts`
- `app/error.tsx`, `app/not-found.tsx` – Fehlerseiten im Rahmen; `app/manifest.ts` + `public/icon-*.png` – installierbare App
- `app/api/webhooks/clerk/route.ts` – gleicht User aus Clerk ab, Löschen dort löscht auch die Inhalte des Users
- `prisma/schema.prisma` – Datenmodell, Änderungen nur über `pnpm db:migrate`

## Module
| Bereich | Seiten | Komponenten | Server Actions | Logik (`features/<bereich>/`, Basis in `shared/lib/`) |
|---|---|---|---|---|
| Startseite | `app/page.tsx` (teils noch Beispieldaten) | – | `practice-plans.ts` | `training-plan` |
| Drill-Bibliothek | `app/drills/(list)` | `features/drills/components/` (`FilterBar`, `DrillGrid`) | `drills.ts`, `filter-presets.ts` | `drill-search`, `drill-filters`, `filter-presets`, `highlight`, `recent-searches` |
| Drill ansehen | `app/drills/[id]`, als Overlay `app/drills/@modal` | `DrillDetailModal`, `DrillDialog`, `features/drills/components/video/CustomVideoPlayer` | `drills.ts` | – |
| Drill einreichen | Formular in `AppShell` | `features/drills/components/SubmitContentModal` | `drills.ts`, `uploadFileToR2.ts` | `drill-form`, `validations/drill`, `r2`, `video-poster` |
| Resources, Fortbildungen | `app/resources`, `app/masterclasses` (je mit `(list)` und `[id]`) | `features/resources/components/` (`ResourcePage`, `ResourceBrowser`, `ResourceCard`, `ResourceForm`, `fresh.ts` zum Nachladen) | `resources.ts`, `uploadFileToR2.ts` (`getPdfUploadTarget`) | `resources`, `upload` (Browser) |
| Playlists | `app/playlists` | `features/playlists/components/` | `playlists.ts` | `playlist-access`, `playlist-order`, `share` |
| Trainingspläne | `app/practice-plans` | `features/practice-plans/components/` | `practice-plans.ts` | `training-plan`, `validations/training` |
| Profil | `app/profile` | `features/profile/components/` | `profile.ts` | `profile` |
| Admin: Übersicht | `app/admin` | `features/admin/components/ViewsChart` | – | `admin-dashboard` |
| Admin: Inhalte | `app/admin/content` | `AdminContentTable`, `AdminContentFilters` | `admin.ts` | `admin-content` |
| Admin: Review | `app/admin/reviews` | `ReviewBoard`, `ReviewPanel` | `admin.ts` | `review`, `review-mails`, `mail` |
| Admin: Coaches | `app/admin/users` | `AdminUserTable`, `AdminInvitations` | `admin-users.ts` | `admin-users` |
| Admin: Auswertung | `app/admin/analytics` (CSV: `export/route.ts`) | `AnalyticsPdfButton`, `AnalyticsPdf` | – | `admin-analytics`, `analytics` |
| Admin: Einstellungen | `app/admin/settings` | `AdminSystemSettings` | `admin-settings.ts` | `system-settings`, `validations/settings` |

Server Actions liegen je Bereich in `features/<bereich>/actions/`. Übergreifend: `features/auth/auth.ts` (`getCurrentUser`, `requireUser`, `actionError`), `features/admin/system-settings.ts` (Wartung, Ankündigung, Upload-Limit, Kategorien; im Client über `features/shell/components/AppSettingsContext.tsx`), `shared/hooks/useUnsavedWarning.ts` (Nachfrage bei offenen Änderungen), `features/auth/roles.ts` (Rollen und Rechte), `shared/lib/prisma.ts`, `features/drills/labels.ts` (deutsche Bezeichnungen).

## Datenfluss
1. `proxy.ts` lässt nur angemeldete User durch.
2. Die Seite (Server Component) prüft URL-Parameter mit zod und ruft Funktionen aus `features/<bereich>/actions/` auf.
3. Jede Action prüft User und Recht selbst, weil `proxy.ts` Actions nicht ausreichend schützt, danach die Eingaben mit zod.
4. Prisma liest oder schreibt, Änderungen lösen ein Neuladen der betroffenen Seiten aus.
5. Videos und Vorschaubilder lädt der Browser direkt zu R2, der Server stellt nur die Upload-Links aus.

## Externe Abhängigkeiten
- Clerk – Anmeldung, Einladungen, Rolle in `publicMetadata`
- Cloudflare R2 – Videos und Bilder, Einrichtung in `docs/R2.md`
- Resend – E-Mails zu Review-Entscheidungen und neuen Einreichungen, Einrichtung in `docs/EMAIL.md`
- PostgreSQL – Daten und Volltextsuche (ADR 0006)

## Wo was hinkommt
- Neue Seite: `app/<bereich>/page.tsx`, ist automatisch geschützt
- Neue Aktion: `features/<bereich>/actions/<bereich>.ts`, beginnt mit `requireUser()`. Wer `getCurrentUser()` nutzt, muss den Wartungsmodus mit `isLockedOut()` selbst prüfen
- Prüfregeln: `features/drills/`; reine Logik: `features/<bereich>/<thema>.ts` mit Test `<thema>.test.ts` daneben (`pnpm test` sucht in `features/` und `shared/`)
- Browser-Abläufe: `e2e/<thema>.e2e.ts`, Regeln in `.claude/rules/tests.md`
- Farben, Schrift, Abstände, Seitenbreite, Fokusring: `docs/DESIGN.md`
- Entscheidungen: `docs/decisions/`; Details je Karte: `docs/KARTEN.md`

## Testumgebung
`.claude/scripts/testumgebung.sh` kopiert das Projekt ohne `.env` nach `~/Library/Caches`, die Server `test` und `test-prod` aus `.claude/launch.json` starten dort mit Wegwerf-Datenbank und nachgestelltem Login. Attrappen und Beispieldaten liegen in `.claude/testumgebung/`. Nutzt die App eine neue Funktion von Clerk oder eine neue Pflichtspalte, dort nachziehen.

## Ordnung halten
- Ein Bereich heißt überall gleich: `app/playlists`, `features/playlists/components/`, `features/playlists/actions/playlists.ts`. Basis-Code ohne Fachlogik liegt in `shared/` (`lib/`, `hooks/`), Bausteine aus shadcn/ui in `components/ui/`; beide importieren nie aus `features/`.
- Der Dateiname sagt, was drin ist. Importe immer über `@/`.
- Ab etwa 300 Zeilen beim nächsten Umbau teilen, nicht auf Vorrat. Kandidaten: `SubmitContentModal`, `FilterBar`, `features/drills/actions/drills.ts`, `PlaylistDetailView`.
- Keine Testseiten in `app/`, jede wird eine echte Adresse. Ersetzter Code wird gelöscht, Git bewahrt ihn auf.
- Jede Information hat einen Ort: Struktur hier, Stand in `docs/STATUS.md`, Fehler in `docs/PROBLEME.md`, Gründe in `docs/decisions/`, Überholtes in `docs/archiv/`.

## Nicht als Vorlage nehmen
- Entwürfe mit Beispieldaten: `app/toolbox/plans`
- PDF-Dateien entstehen im Browser. Schriften, Farben und Download stehen in `shared/lib/pdf.ts`, genutzt von `PlanPdf` und `AnalyticsPdf`.
