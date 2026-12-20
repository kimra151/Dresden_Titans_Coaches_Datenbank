# Projektübersicht: Dresden Titans „Coaches Vault“

Stand: 12.12.2026

**Grundlage:** Commit `a1b84ab` („Updates“) auf `main`, auch auf GitHub. Er enthält den Stand, den ich am 10.12. gelesen habe; seither wurde im Projektordner keine Datei geändert.

**Geprüft durch Lesen des Codes.** Die App wurde nicht gestartet oder gebaut. Einige lange Oberflächen-Dateien wurden nur in Auszügen gelesen (Funktionen, Texte, Änderungen).

---

## 1. Was die App ist

Eine interne Web-App für Basketball-Coaches: Übungsvideos („Drills“) hochladen und finden, in Playlists sammeln, Trainingspläne bauen, plus Admin-Bereich.

**Technik:** Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Prisma 6 mit PostgreSQL, Clerk (Anmeldung), Cloudflare R2 (Videospeicher).

```mermaid
flowchart LR
  B[Browser: Seiten und Komponenten] -->|Server Actions| A[lib/actions]
  A --> P[Prisma] --> DB[(PostgreSQL)]
  A -->|Upload-Link| R[(Cloudflare R2)]
  B -->|Video direkt hochladen| R
  C[Clerk] -->|Anmeldung| A
  C -->|Webhook| W[api/webhooks/clerk] --> P
```

---

## 2. Probleme, die du kennen solltest

### Sicherheit (zuerst)

| # | Problem | Wo |
|---|---|---|
| 1 | **Die R2-Zugangsschlüssel stehen im Klartext im Code und sind in `origin/main` auf GitHub.** Schlüssel in Cloudflare sperren und neu erzeugen. Datei löschen reicht nicht, die Schlüssel bleiben in der Git-Historie. | `test-r2.mjs` |
| 2 | Der Routenschutz liegt unter `app/middleware.ts`. Next.js lädt ihn nur aus dem Projekt-Hauptordner (heute `proxy.ts`). Er schützt also nichts, und Clerks `auth()` funktioniert ohne ihn nicht. | `app/middleware.ts` |
| 3 | Selbst am richtigen Ort fehlen `/playlists` und `/practice-plans` in der Schutzliste. | `app/middleware.ts` |
| 4 | Upload-Links gibt es ohne Anmeldung (Test-User fest eingetragen). | `shared/actions/uploadFileToR2.ts` |
| 5 | Playlists und Trainingspläne nutzen einen festen Test-User statt der echten Anmeldung. Alle teilen sich dieselben Daten. In einer neuen Datenbank gibt es diesen User nicht, dann laden beide gar nicht. | `features/playlists/actions/playlists.ts`, `practice-plans.ts` |
| 6 | Beim Speichern eines Plans werden die Einträge gelöscht, ohne zu prüfen, wem der Plan gehört. | `updatePracticePlan` |

### Funktioniert nicht

| # | Problem | Wo |
|---|---|---|
| 7 | **Upload speichert keinen Drill:** gesendet wird `duration: "10 Min"`, die Datenbank erwartet eine Zahl. Das Video landet trotzdem in R2. | `SubmitContentModal.tsx`, `features/drills/validation.ts`, `createDrill` |
| 8 | Der Clerk-Webhook liegt unter `api/` statt `app/api/` und ist deshalb nicht erreichbar. | `api/webhooks/clerk/route.ts` |
| 9 | Die Benutzerverwaltung fragt das Feld `team` ab, das es im Datenbankschema nicht gibt. Die Liste lädt nicht. | `features/admin/actions/admin-users.ts` |
| 10 | Alte Links `/player-dev/...` führen ins Leere: nach „Neuer Plan“ und beim Klick auf eine Playlist-Karte. | `app/practice-plans/new/page.tsx`, `PlaylistGrid.tsx` |
| 11 | Links ohne Seite: `/movement`, `/workouts` (Sidebar), `/plans` (Dashboard), `/login` (Einladungsmail). | `Sidebar.tsx`, `app/page.tsx`, `inviteUser` |
| 12 | `revalidateTag` mit nur einem Argument ist in Next 16 veraltet und ein TypeScript-Fehler. Zusammen mit Nr. 9 bricht der Build voraussichtlich ab. | `drills.ts`, `admin-settings.ts` |
| 13 | `revalidatePath` zeigt noch auf die alten `/player-dev/...`-Pfade, Listen aktualisieren sich verspätet. | `drills.ts`, `playlists.ts`, `practice-plans.ts` |

### Wirkungslos oder halb fertig

- Views werden nie gezählt und `lastLoginAt` nie gesetzt. Dashboard- und Analytics-Zahlen dazu bleiben 0.
- System-Einstellungen (Wartungsmodus, Banner, Upload-Limit, Mail-Vorlagen) werden gespeichert, aber nirgends angewendet.
- Kategorie deaktivieren ändert die Filter der Bibliothek nicht (`FilterBar` nutzt eine feste Liste).
- E-Mails bei Freigabe oder Ablehnung werden nur in die Konsole geschrieben.
- Neue Drills haben Status `PENDING` und erscheinen erst nach Admin-Freigabe in der Bibliothek.
- `DrillCard` prüft Level wie `BEGINNER`, die es nicht gibt. Alle Badges sehen gleich aus.
- Im Drill-Picker hinzugefügte Übungen zeigen Aufbau und Cues erst nach Speichern und Neuladen.
- `npm run lint` (`next lint`) gibt es in Next 16 nicht mehr; `db:seed` verweist auf eine fehlende `prisma/seed.ts`; `db:deploy` hat keinen `migrations`-Ordner.
- Der Docker-Healthcheck ruft `/api/health` auf, diese Route gibt es nicht. `docker-compose.yml` reicht keine Clerk-Schlüssel durch.

---

## 3. Ordnerbaum

Der Buchstabe verweist auf den Funktionsbereich in Abschnitt 4.

```
dtcd/dresden-titans-app/
├── .dockerignore  .gitignore  .npmrc                         K
├── .env                          (geheim, nicht gelesen)     K
├── AGENTS.md  CLAUDE.md                                      K
├── Dockerfile  docker-compose.yml                            K
├── eslint.config.mjs  next.config.ts  next-env.d.ts          K
├── package.json  package-lock.json  pnpm-lock.yaml           K
├── postcss.config.mjs  tsconfig.json                         K
├── test-r2.mjs                                               K
├── prisma/schema.prisma                                      B
├── public/  file.svg globe.svg next.svg vercel.svg window.svg  K
├── api/webhooks/clerk/route.ts                               C
├── app/
│   ├── layout.tsx  globals.css  favicon.ico                  A
│   ├── middleware.ts                                         C
│   ├── hooks/useRole.ts                                      C
│   ├── sign-in/[[...sign-in]]/page.tsx                       C
│   ├── sign-up/[[...sign-up]]/page.tsx                       C
│   ├── page.tsx                                              I
│   ├── resources/page.tsx                                    I
│   ├── masterclasses/page.tsx                                I
│   ├── toolbox/plans/page.tsx                                I
│   ├── drills/page.tsx                                       D
│   ├── drills/[id]/page.tsx                                  D
│   ├── submit/page.tsx                                       E
│   ├── playlists/page.tsx  new/page.tsx  [id]/page.tsx       F
│   ├── practice-plans/page.tsx  new/page.tsx  [id]/page.tsx  G
│   ├── admin/layout.tsx  page.tsx                            H
│   ├── admin/content/  reviews/  settings/  users/ (page.tsx) H
│   ├── (dev)/sandbox/page.tsx                                J
│   └── testDasboard/ testDetail/ testDrillLibrary/ testplay/ (page.tsx)  J
├── components/
│   ├── AppShell.tsx  Sidebar.tsx  Header.tsx                 A
│   ├── auth/AuthHero.tsx                                     C
│   ├── drills/  DrillCard DrillDetailModal DrillGrid EmptyState
│   │            ErrorState FilterBar PageHeader Pagination skeletons  D
│   ├── video/CustomVideoPlayer.tsx                           D
│   ├── SubmitContentModal.tsx                                E
│   ├── playlists/  CreatePlaylistModal PlaylistDetailView PlaylistGrid
│   │               PlaylistSelector PlaylistSkeleton         F
│   ├── practice-plans/  DrillPickerModal PlanListSkeleton PlanPrintView
│   │                    PracticePlanBuilder PracticePlanList G
│   ├── admin/  AdminAnalytics AdminContentTable AdminDashboardClient
│   │           AdminReviewQueue AdminSystemSettings AdminUserTable
│   │           SeasonReportPdf                               H
│   └── DrillDetailModal  TestDrillSection  TestMasterclass  TestResources  J
└── lib/
    ├── prisma.ts  r2.ts  utils.ts                            B
    ├── types/drill.ts  utils/labels.ts  validations/drill.ts B
    ├── auth.ts  roles.ts                                     C
    └── actions/
        ├── drills.ts                                         D, E
        ├── uploadFileToR2.ts                                 E
        ├── playlists.ts                                      F
        ├── practice-plans.ts                                 G
        ├── admin.ts admin-users.ts admin-settings.ts admin-analytics.ts  H
        └── route.ts                                          J
```

Automatisch erzeugt und nicht einzeln aufgeführt: `node_modules/` (Pakete), `.next/` (Build-Cache), `.claude/` (Arbeitskopien von Claude), `.git/`.

---

## 4. Was zusammengehört

### A. Grundgerüst und Navigation

`layout.tsx` umschließt jede Seite mit `ClerkProvider` und `AppShell`. `AppShell` setzt `Sidebar` und `Header` zusammen.

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `app/layout.tsx` | Rahmen, Schriften (Inter, Sora), Seitentitel | `RootLayout` |
| `app/globals.css` | Titans-Farben und Animationen | – |
| `app/favicon.ico` | Browser-Icon | – |
| `features/shell/components/AppShell.tsx` | Merkt sich Menü offen/eingeklappt | `AppShell` |
| `features/shell/components/Sidebar.tsx` | Menü links, öffnet den Upload. Name „Steve Lang“ ist fest eingetragen | `Sidebar`, `NavItem`, `Section`, `toggleSection` |
| `features/shell/components/Header.tsx` | Pfadanzeige oben; Suche und Glocke sind nur Optik | `Header`, `formatBreadcrumbSegment` |

### B. Datenbank und gemeinsame Grundlagen

| Datei | Aufgabe | Inhalt |
|---|---|---|
| `prisma/schema.prisma` | Datenbankstruktur | siehe unten |
| `shared/lib/prisma.ts` | Eine gemeinsame DB-Verbindung | `prisma` |
| `shared/lib/r2.ts` | Verbindung zum Videospeicher | `s3Client` |
| `lib/utils.ts` | leer | – |
| `features/drills/types.ts` | TypeScript-Typen | `Drill`, `DrillAuthor`, `DrillListItem`, `PaginatedDrills` |
| `features/drills/validation.ts` | Eingabeprüfung (Zod) | `CATEGORIES`, `LEVELS`, `SUBCATEGORIES`, `createDrillSchema`, `getDrillsSchema` |
| `shared/lib/labels.ts` | Anzeigenamen | `CATEGORY_LABELS`, `LEVEL_LABELS`, `ALL_CATEGORIES`, `ALL_LEVELS`, `ALL_SUBCATEGORIES` |

**Tabellen**

| Tabelle | Inhalt | Beziehung |
|---|---|---|
| `User` | Coach: Clerk-ID, E-Mail, Rolle, Status | besitzt Drills, Playlists, Pläne |
| `Drill` | Übung mit Video, Kategorie, Level, Status, Papierkorb (`deletedAt`) | gehört zu `User` |
| `Playlist` + `PlaylistDrill` | Sammlung und Reihenfolge der Drills | verbindet `Playlist` und `Drill` |
| `PracticePlan` + `PracticePlanItem` | Trainingsplan und seine Zeilen | Zeile kann auf einen `Drill` zeigen oder freier Text sein |
| `DrillView` | Video-Aufrufe (wird noch nie beschrieben) | – |
| `SystemSetting` | Globale Einstellungen (eine Zeile) | – |
| `CategoryConfig` | Kategorie aktiv/inaktiv | – |

Feste Werte: `Category` (7), `Level` (U10 bis Pro, Alle), `Visibility` (privat, Team, öffentlich), `DrillStatus` (`PENDING`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `REVISION_REQUESTED`), `UserStatus` (`ACTIVE`, `BANNED`).

### C. Anmeldung und Rollen

Rollen: `JUGENDCOACH`, `COACH`, `HEADCOACH`, `ADMIN`. Der Admin-Bereich prüft die Rolle in der Datenbank.

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `app/sign-in/…/page.tsx` | Anmeldeseite | `SignInPage` |
| `app/sign-up/…/page.tsx` | Registrierung | `SignUpPage` |
| `features/auth/components/AuthHero.tsx` | Werbetext neben dem Formular | `AuthHero` |
| `app/middleware.ts` | Sollte Seiten schützen (falscher Ort, Problem 2) | `clerkMiddleware`, `isProtectedRoute` |
| `api/webhooks/clerk/route.ts` | Sollte Clerk-Benutzer in die DB übernehmen (falscher Ort, Problem 8) | `POST`, `displayName` |
| `features/auth/roles.ts` | Rollen und Rechte (Upload, Löschen, Rollen vergeben) | `parseRole`, `roleHas`, `PERMISSIONS` |
| `features/auth/auth.ts` | Aktuellen Benutzer holen. **Wird nirgends importiert** | `getCurrentUser`, `hasPermission` |
| `features/auth/useRole.ts` | Rolle im Browser. **Wird nirgends benutzt** | `useRole` |

Die Rechte aus `roles.ts` werden beim Hochladen und Löschen noch nicht geprüft.

### D. Drill-Bibliothek (ansehen, suchen, filtern)

Ablauf: `drills/page.tsx` liest die Filter aus der Adresse, ruft `getDrills` auf, `DrillGrid` zeigt `DrillCard`s. Ein Klick öffnet `drills/[id]` mit `getDrillById` und `DrillDetailModal`.

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `app/drills/page.tsx` | Übersichtsseite, 12 pro Seite | `DrillsPage` |
| `app/drills/[id]/page.tsx` | Detailseite | `DrillDetailPage` |
| `features/drills/components/PageHeader.tsx` | Überschrift | `PageHeader` |
| `features/drills/components/FilterBar.tsx` | Suche, Kategorie, Level, Spielform (1v1 …) | `FilterBar`, `updateFilter`, `toggleSubcategory`, `handleSearchChange`, `clearAllFilters`, `FilterBadge` |
| `features/drills/components/DrillGrid.tsx` | Kartenraster | `DrillGrid`, `DrillGridWithSuspense` (ungenutzt) |
| `features/drills/components/DrillCard.tsx` | Eine Karte | `DrillCard`, `LevelBadge` |
| `features/drills/components/Pagination.tsx` | Seiten blättern | `Pagination`, `goToPage`, `getVisiblePages` |
| `features/drills/components/EmptyState.tsx` | „Keine Drills gefunden“ | `EmptyState` |
| `features/drills/components/ErrorState.tsx` | Fehlermeldung | `ErrorState` |
| `features/drills/components/skeletons.tsx` | Ladeplatzhalter | `DrillGridSkeleton` |
| `features/drills/components/DrillDetailModal.tsx` | Video, Ablauf, Punkte, Fehler; Favorit ist nur lokal | `DrillDetailModal`, `handleClose`, `toggleFavorite`, `ActionButton`, `MetaBadge`, `RightPanel` |
| `features/drills/components/video/CustomVideoPlayer.tsx` | Eigener Videoplayer (Tasten: Leertaste/k, Pfeile, f, m) | `togglePlay`, `toggleMute`, `handleVolumeChange`, `skipTime`, `toggleFullscreen`, `handleSeek`, `updateProgress`, `formatTime`, `handleMouseMove` |

**`features/drills/actions/drills.ts`**

| Funktion | Macht |
|---|---|
| `getOrCreateUser` | Angemeldeten Benutzer holen oder anlegen |
| `createDrill` | Drill prüfen und speichern |
| `getDrills` | Freigegebene, nicht gelöschte Drills mit Filtern (60 s Cache) |
| `getDrillById` | Ein Drill; nicht freigegebene nur für Autor oder Admin |
| `getMyDrills` | Eigene Drills (noch nirgends angezeigt) |
| `deleteDrill` | In den Papierkorb (noch kein Knopf dafür) |
| `revalidateDrillCaches` | Cache leeren |

### E. Video hochladen

Ablauf: Formular → `getPresignedUrl` (befristeter Link, 60 s) → Browser lädt direkt zu R2 → `createDrill` speichert den Eintrag.

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `features/drills/components/SubmitContentModal.tsx` | Formular in zwei Schritten, max. 500 MB | `handleDrag`, `handleDrop`, `handleChange`, `validateFile`, `toggleSubCategory`, `handleAddPoint`, `handleRemovePoint`, `updateKeyPoint`, `handleUpload`, `resetForm`, `getFieldError` |
| `app/submit/page.tsx` | Zeigt das Formular als eigene Seite | `SubmitPage` |
| `shared/actions/uploadFileToR2.ts` | Upload-Link erzeugen | `getPresignedUrl`, `checkRateLimit` (5 pro Minute), `sanitizeFileName` |

Der Reiter „Meine Uploads“ ist noch leer.

### F. Playlists

Ablauf: Liste → neu anlegen → im Drill-Detail per „In den Plan“ Drills hinzufügen → Playlist ansehen.

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `app/playlists/page.tsx` | Alle Playlists | `PlaylistsPage` |
| `app/playlists/new/page.tsx` | Neue Playlist | `NewPlaylistPage`, `handleSubmit` |
| `app/playlists/[id]/page.tsx` | Eine Playlist | `PlaylistDetailPage` |
| `features/playlists/components/PlaylistGrid.tsx` | Kacheln | `PlaylistGrid`, `formatDate` |
| `features/playlists/components/PlaylistDetailView.tsx` | Drill-Liste, entfernen, löschen | `handleRemoveDrill`, `handleDeletePlaylist` |
| `features/playlists/components/PlaylistSelector.tsx` | Aufklappmenü im Drill-Detail | `loadPlaylists`, `togglePlaylist`, `handlePlaylistCreated` |
| `features/playlists/components/CreatePlaylistModal.tsx` | Anlege-Fenster | `CreatePlaylistModal`, `handleSubmit` |
| `features/playlists/components/PlaylistSkeleton.tsx` | Ladeplatzhalter | `PlaylistSkeleton` |
| `features/playlists/actions/playlists.ts` | Datenzugriff | `getUserPlaylists`, `getPlaylistWithDrills`, `createPlaylist`, `addDrillToPlaylist`, `removeDrillFromPlaylist`, `isDrillInPlaylist` (ungenutzt), `deletePlaylist` |

### G. Trainingspläne

Ablauf: neuen Plan anlegen → Drills wählen oder freie Übungen eintragen → per Ziehen sortieren → speichern → drucken/PDF.

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `app/practice-plans/page.tsx` | Alle Pläne | `PracticePlansPage` |
| `app/practice-plans/new/page.tsx` | Neuer Plan | `NewPracticePlanPage`, `handleSubmit` |
| `app/practice-plans/[id]/page.tsx` | Plan bearbeiten | `PracticePlanDetailPage` |
| `features/practice-plans/components/PracticePlanList.tsx` | Kartenliste | `PracticePlanList`, `handleDelete` |
| `features/practice-plans/components/PracticePlanBuilder.tsx` | Editor mit Zeitachse ab 18:00 | `calculateTimes`, `handleDragEnd`, `addDrill`, `addCustomItem`, `removeItem`, `updateItemDuration`, `updateItemField`, `handleSave`, `SortablePlanItem`, `MetaField` |
| `features/practice-plans/components/DrillPickerModal.tsx` | Drill auswählen (max. 50) | `DrillPickerModal`, `loadDrills` |
| `features/practice-plans/components/PlanPrintView.tsx` | Druckansicht | `PlanPrintView`, `handlePrint` |
| `features/practice-plans/components/PlanListSkeleton.tsx` | Ladeplatzhalter | `PlanListSkeleton` |
| `features/practice-plans/actions/practice-plans.ts` | Datenzugriff | `getPracticePlans`, `getPracticePlan`, `createPracticePlan`, `updatePracticePlan`, `deletePracticePlan`, `getPlaylistsForBuilder` (ungenutzt) |

### H. Admin-Bereich

`admin/layout.tsx` lässt nur `ADMIN` durch, alle anderen sehen „404“. Jede Admin-Funktion prüft das zusätzlich mit `checkAdmin`. Es gibt keinen Menüpunkt, man muss `/admin` eintippen.

| Seite | Komponente | Server-Datei | Funktionen der Server-Datei |
|---|---|---|---|
| `admin/page.tsx` (Kennzahlen; `tzOffsetMs`, `startOfTodayInTZ`, `dayKeyInTZ`) | `AdminDashboardClient` (`KpiCard`, `ChartPlaceholder`) | direkt über Prisma | – |
| `admin/content/page.tsx` | `AdminContentTable` (`toggleSort`, `handleSelect`, `handleSelectAll`, `startEdit`, `saveEdit`, `updateUrl`) | `admin.ts` | `getAdminDrills`, `inlineUpdateDrill`, `batchUpdateDrillStatus`, `softDeleteDrills`, `restoreDrills` |
| `admin/reviews/page.tsx` | `AdminReviewQueue` (`handleDragEnd`, `handleApprove`, `handleReject`, `Column`, `DraggableCard`) | `admin.ts` | `getReviewQueue`, `updateReviewStatus`, `saveAdminNotes` |
| `admin/users/page.tsx` | `AdminUserTable` (`InviteModal`) | `admin-users.ts` | `getAdminUsers`, `updateUserMetadata`, `toggleUserBanStatus`, `inviteUser` |
| `admin/settings/page.tsx` | `AdminSystemSettings` | `admin-settings.ts` | `getSystemSettings`, `getAdminSettingsData`, `updateSystemSettings`, `toggleCategoryStatus` |
| **keine Seite** | `AdminAnalytics` (`handleExportCsv`, `handleExportPdf`) + `SeasonReportPdf` | `admin-analytics.ts` | `getAnalyticsData`, `getStartDate` |

`AdminAnalytics` ist fertig gebaut, aber nirgends eingebunden.

### I. Seiten mit Beispieldaten (ohne Datenbank)

| Datei | Zeigt | Funktionen |
|---|---|---|
| `app/page.tsx` | Dashboard: Trainings, Pläne, Playlists, neue Drills | `DashboardPage` |
| `app/resources/page.tsx` | Vorlagen, Videos, Studien, Bücher mit Filter | `ResourcesPage` |
| `app/masterclasses/page.tsx` | Fortbildungen | `ClinicsPage` |
| `app/toolbox/plans/page.tsx` | Zweiter, älterer Plan-Baukasten ohne Speichern (nicht im Menü) | `PracticeBuilder`, `addBlock`, `removeBlock`, `updateBlock`, `loadTemplate` |

### J. Entwürfe und ungenutzter Code

| Datei | Was es ist |
|---|---|
| `app/testDasboard/page.tsx` | Dashboard-Entwurf, sehr ähnlich zu `app/page.tsx` |
| `app/testDetail/page.tsx` | Detailfenster-Entwurf; bleibt als Seite leer (`isOpen` fehlt) |
| `app/testDrillLibrary/page.tsx` | Bibliotheks-Entwurf mit Listen- und Galerieansicht |
| `app/testplay/page.tsx` | Playlist-Entwurf |
| `app/(dev)/sandbox/page.tsx` | Testseite für das Upload-Fenster |
| `components/DrillDetailModal.tsx` | Alte Version des Detailfensters (nicht importiert) |
| `components/TestDrillSection.tsx` | Detail-Entwurf (nicht importiert) |
| `components/TestMasterclass.tsx` | Fortbildungs-Entwurf (nicht importiert) |
| `components/TestResources.tsx` | Ressourcen-Entwurf (nicht importiert) |
| `shared/actions/route.ts` | `GET` für Drills ohne Freigabeprüfung. Liegt außerhalb von `app/`, wird also nicht bedient |

### K. Konfiguration und Betrieb

| Datei | Aufgabe |
|---|---|
| `package.json` | Pakete und Befehle (`dev`, `build`, `start`, `type-check`, `db:*`) |
| `pnpm-lock.yaml`, `package-lock.json` | Feste Paketversionen. Zwei Sperrdateien für zwei Paketmanager: auf eine festlegen (laut `package.json` pnpm) |
| `.npmrc` | `node-linker=hoisted` |
| `next.config.ts` | Standalone-Build, Server Actions bis 500 MB |
| `tsconfig.json`, `next-env.d.ts` | TypeScript; `@/` meint den Projektordner |
| `eslint.config.mjs` | Code-Regeln |
| `postcss.config.mjs` | Bindet Tailwind ein |
| `Dockerfile` | Produktions-Image in Stufen |
| `docker-compose.yml` | App plus PostgreSQL |
| `.dockerignore`, `.gitignore` | Was nicht ins Image bzw. nach Git kommt |
| `.env` | Geheime Einstellungen (nicht in Git) |
| `test-r2.mjs` | Verbindungstest für R2 (`testR2`), siehe Problem 1 |
| `AGENTS.md`, `CLAUDE.md` | Hinweise für KI-Assistenten |
| `public/*.svg` | Standard-Icons der Next.js-Vorlage |

`README.md` wurde in `a1b84ab` gelöscht.

---

## 5. Entfernt: `backend/` und `frontend/` (nur noch in der Git-Historie)

Reste eines früheren Aufbaus als Monorepo, in `a1b84ab` gelöscht; der letzte Stand mit ihnen ist `ffd35da`. Sie verweisen auf `packages/…` und `turbo`, die es nicht gibt. Die heutige App braucht sie nicht.

### backend (NestJS-API)

| Datei | Aufgabe | Funktionen |
|---|---|---|
| `src/main.ts` | Start, CORS, Präfix `/api/v1` | `bootstrap` |
| `src/app.module.ts` | Hauptmodul | `AppModule` |
| `src/videos/videos.module.ts` | Video-Modul | `VideosModule` |
| `src/videos/videos.controller.ts` | `GET /videos` | `findAll` |
| `src/videos/videos.service.ts` | Videos laden. Nutzt `basketballDrill`, das es im Schema nicht gibt | `getAllVideos` |
| `src/storage/storage.service.ts` | Abspiel-Link, 15 Minuten | `generateTemporaryStreamUrl` |
| `prisma/prisma.service.ts` | DB-Verbindung | `onModuleInit`, `onModuleDestroy` |
| `package.json`, `tsconfig.json`, `nest-cli.json`, `.eslintrc.js`, `Dockerfile`, `.dockerignore` | Konfiguration | – |
| `node_modules/@dresden-titans/{config,database,utils}` | Verknüpfungen ins Leere | – |
| `.DS_Store`, `src/.DS_Store` | macOS-Datei, unnötig | – |

### frontend (Next.js)

| Datei | Aufgabe |
|---|---|
| `src/app/masterclasses/page.tsx`, `resources/page.tsx`, `toolbox/plans/page.tsx` | Identisch mit den damaligen Seiten der Hauptapp (`ffd35da`) |
| `src/app/globals.css`, `next.config.js`, `package.json.tmp` | leer |
| `package.json`, `tsconfig.json`, `next-env.d.ts`, `postcss.config.mjs`, `.eslintrc.js`, `Dockerfile`, `.dockerignore` | Konfiguration |
| `node_modules/@dresden-titans/{config,database,ui,utils}` | Verknüpfungen ins Leere |
| `.next/dev/**` (33 Dateien), `tsconfig.tsbuildinfo`, `.DS_Store` | Erzeugte Dateien |

---

## 6. Umgebungsvariablen

| Variable | Wofür |
|---|---|
| `DATABASE_URL`, `DIRECT_URL` | PostgreSQL |
| `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_DOMAIN` | Videospeicher |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk (liest die Bibliothek selbst) |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Webhook |
| `NEXT_PUBLIC_URL` | Link in Einladungen |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `BACKEND_PORT` | nur Docker |

---

## 7. Was ist echt, was Attrappe?

| Bereich | Stand |
|---|---|
| Drill-Bibliothek | echt (Datenbank) |
| Upload | angebunden, speichert aber nicht (Problem 7) |
| Playlists, Trainingspläne | echt, aber mit Test-User |
| Admin | angebunden, Teile defekt oder ohne Wirkung |
| Dashboard, Resources, Fortbildungen, Toolbox-Baukasten | Beispieldaten |

**Sinnvolle Reihenfolge:** 1) R2-Schlüssel tauschen und `test-r2.mjs` entfernen, 2) `middleware.ts` und Webhook an den richtigen Ort, 3) Upload und Anmeldung in Playlists/Plänen reparieren, 4) Entwürfe aufräumen.
