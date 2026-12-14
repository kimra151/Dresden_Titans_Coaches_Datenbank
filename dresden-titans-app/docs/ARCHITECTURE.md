# Architektur (Stand: 2026-12-14, uncommittet auf b5343e4)

Coaches Vault: interne Video-Datenbank und Trainingsplaner der Dresden Titans. Next.js 16 (App Router), React 19, Prisma/PostgreSQL, Clerk, Cloudflare R2, Tailwind.

## Einstiegspunkte
- `proxy.ts` – schützt alle Seiten, öffentlich sind nur Login, Registrierung und Clerk-Webhook
- `app/layout.tsx` + `components/AppShell.tsx` – Rahmen mit `Sidebar`, `Header` und dem Formular zum Einreichen
- `app/api/webhooks/clerk/route.ts` – gleicht User aus Clerk ab, Löschen dort löscht auch die Inhalte des Users
- `prisma/schema.prisma` – Datenmodell, Änderungen nur über `pnpm db:migrate`

## Module
| Bereich | Seiten | Komponenten | Server Actions | Logik in `lib/` |
|---|---|---|---|---|
| Drill-Bibliothek | `app/drills/(list)` | `components/drills/` (`FilterBar`, `DrillGrid`) | `drills.ts`, `filter-presets.ts` | `drill-search`, `drill-filters`, `filter-presets`, `highlight`, `recent-searches` |
| Drill ansehen | `app/drills/[id]`, als Overlay `app/drills/@modal` | `DrillDetailModal`, `DrillDialog`, `components/video/CustomVideoPlayer` | `drills.ts` | – |
| Drill einreichen | Formular in `AppShell` | `components/SubmitContentModal` | `drills.ts`, `uploadFileToR2.ts` | `drill-form`, `validations/drill`, `r2`, `video-poster` |
| Playlists | `app/playlists` | `components/playlists/` | `playlists.ts` | `playlist-access`, `playlist-order`, `share` |
| Trainingspläne | `app/practice-plans` | `components/practice-plans/` | `practice-plans.ts` | `training-plan`, `validations/training` |
| Profil | `app/profile` | `components/profile/` | `profile.ts` | `profile` |
| Admin: Übersicht | `app/admin` | `components/admin/ViewsChart` | – | `admin-dashboard` |
| Admin: Inhalte | `app/admin/content` | `AdminContentTable`, `AdminContentFilters` | `admin.ts` | `admin-content` |
| Admin: Review | `app/admin/reviews` | `ReviewBoard`, `ReviewPanel` | `admin.ts` | `review`, `mail` |
| Admin: Coaches | `app/admin/users` | `AdminUserTable`, `AdminInvitations` | `admin-users.ts` | `admin-users` |
| Admin: Einstellungen | `app/admin/settings` | `AdminSystemSettings` | `admin-settings.ts` | – |

Server Actions liegen in `lib/actions/`. Übergreifend: `lib/auth.ts` (`getCurrentUser`, `requireUser`), `lib/roles.ts` (Rollen und Rechte), `lib/prisma.ts`, `lib/utils/labels.ts` (deutsche Bezeichnungen).

## Datenfluss
1. `proxy.ts` lässt nur angemeldete User durch.
2. Die Seite (Server Component) prüft URL-Parameter mit zod und ruft Funktionen aus `lib/actions/` auf.
3. Jede Action prüft User und Recht selbst, weil `proxy.ts` Actions nicht ausreichend schützt, danach die Eingaben mit zod.
4. Prisma liest oder schreibt, Änderungen lösen ein Neuladen der betroffenen Seiten aus.
5. Videos und Vorschaubilder lädt der Browser direkt zu R2, der Server stellt nur die Upload-Links aus.

## Externe Abhängigkeiten
- Clerk – Anmeldung, Einladungen, Rolle in `publicMetadata`
- Cloudflare R2 – Videos und Bilder, Einrichtung in `docs/R2.md`
- Resend – E-Mails zu Review-Entscheidungen, Einrichtung in `docs/EMAIL.md`
- PostgreSQL – Daten und Volltextsuche (ADR 0006)

## Wo was hinkommt
- Neue Seite: `app/<bereich>/page.tsx`, ist automatisch geschützt
- Neue Aktion: `lib/actions/<bereich>.ts`, beginnt mit `requireUser()` oder `getCurrentUser()`
- Prüfregeln: `lib/validations/`; reine Logik: `lib/<thema>.ts` mit Test `lib/<thema>.test.ts` (nur dort sucht `pnpm test`)
- Entscheidungen: `docs/decisions/`; Details je Karte: `docs/KARTEN.md`

## Nicht als Vorlage nehmen
- Entwürfe mit Beispieldaten: `app/toolbox/plans`
- Nirgends verlinkt oder importiert: `app/testDasboard`, `app/testDetail`, `app/testDrillLibrary`, `app/testplay`, `components/TestDrillSection`, `TestMasterclass`, `TestResources`
- Nicht eingebunden: `components/admin/AdminAnalytics`, `SeasonReportPdf`, `lib/actions/admin-analytics.ts`
