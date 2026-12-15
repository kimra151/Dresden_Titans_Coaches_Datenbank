# Epic 7 – Mobile App-Gefühl, Tablet-Ansicht, fluider Desktop

Auftrag für den Coaches Vault der Dresden Titans. `CLAUDE.md` und `.claude/rules/` gelten, hier steht nur, was darüber hinausgeht.

## 1. Ziel

1. **Mobile (höchste Priorität):** Auf dem Handy wirkt der Vault wie eine App: Bottom Navigation, Bottom Sheets, Skeletons, Safe Areas, installierbar auf dem Homescreen.
2. **Tablet:** eigene Ansicht mit schmaler Navigationsleiste und zwei Spalten.
3. **Desktop:** Identität, Navigation und Funktionen bleiben, das Layout ist von 1024 bis 2560 px sauber.

**Nutzer:** Coaches der Dresden Titans und Admins, nur mit Login. Sie stehen oft in der Halle, bedienen mit einer Hand und haben schlechtes Netz. Die drei wichtigsten Abläufe am Handy:
- A: Drill suchen, filtern, Video ansehen
- B: Trainingsplan des Tages öffnen und in der Halle ablesen
- C: Drill zu Playlist oder Plan hinzufügen

Im Zweifel entscheidet, was A bis C schneller macht.

**Nicht Teil des Epics:** Hero, Store-Badges, Newsletter, Social Proof, Footer, FAQ, Mega-Menü, Dark Theme, Service Worker, Offline, Push, neue Fachfunktionen, Logik-Umbauten.

## 2. Ausgangslage (gemessen am 14.12.2026, Testumgebung, Rolle admin; Stand Code 15.12.2026, Commit faf1320)

- **Kein horizontales Überlaufen der Seite** auf 19 Routen bei 320, 390, 844 (quer), 768, 1024, 1440 und 2560 px. Nicht erfasst: Inhalte, die in inneren Containern abgeschnitten werden, und `/practice-plans/[id]`.
- **Touch-Ziele sind das Hauptproblem.** Elemente unter 44 px bei 390 px Breite: `/drills` 18 von 21, `/practice-plans` 18 von 18, `/masterclasses` 16 von 16, `/admin/content` 137 von 142. Grobe Zählung ohne vergrößerte Trefferflächen, in Phase 0 verfeinern.
- **Navigation:** unter 1024 px nur Hamburger mit Schublade (`components/Sidebar.tsx`), keine Tablet-Ansicht.
- **Ladezustände** gibt es nur unter `app/drills`. `error.tsx`, `not-found.tsx`, Manifest und App-Icons fehlen ganz.
- **Schon vorhanden, wiederverwenden:** natives `<dialog>` in allen Dialogen, fertiges Bottom Sheet in `components/drills/FilterBar.tsx`, Skeletons in `components/drills/skeletons.tsx`, `tailwindcss-animate`, Drag-Griffe mit `touch-none` in Plänen und Playlists.
- **Breakpoints sind einheitlich** (nur Tailwind-Standard). Uneinheitlich sind Schriftgrößen (`text-[9px]` bis `text-[24px]` als Einzelwerte), Containerbreiten (600, 1000, 1280, 1400 px) und feste Hex-Farben neben den Tokens (`#1E5AA8`, `#0B1F3A`).
- **Seit der Messung neu gebaut, Zahlen dort veraltet:** `/resources` und `/masterclasses` laufen mit echten Daten (Liste, Detailseite `[id]`, Pflege nur für Admins, PDF-Upload, „Gesehen“ bei Fortbildungen, `components/resources/`). Die Startseite `/` zeigt echte Begrüßung und Trainingspläne.
- **Noch Entwürfe mit Beispieldaten:** auf `/` die Bereiche „Weiterlernen“, „Meine Playlisten“ und „Neue Übungen“; `/toolbox/plans` ganz.
- **Nur per Hover sichtbar:** Löschen in `app/toolbox/plans/page.tsx:256` (`opacity-0 group-hover:opacity-100`). Resources und Fortbildungen in Phase 0 neu prüfen. `components/admin/ReviewBoard.tsx` zieht mit HTML5-Drag, das auf Touch nicht zuverlässig geht, dort müssen die Knöpfe reichen.

## 3. Vor dem Start

1. Arbeitsverzeichnis sauber (Stand 15.12.: alles in faf1320). Sonst anhalten und nachfragen.
2. Eigener Branch `epic-7-mobile`. Ein Commit je Phase, nicht pushen.
3. Erledigt: Der Hänger beim Neuladen ist mit Next 16.5.1 behoben (nur in der Testumgebung gemessen). Tote Links sind bereinigt, `/movement` und `/workouts` sind aus der Sidebar entfernt und kommen nicht in die mobile Navigation.
4. Empfohlen: Die echte Datenbank ist vor Phase 3 migriert und eine HTTPS-Testadresse steht, sonst lässt sich nach 3b nicht am Handy testen. Fehler aus Migration und Umbau sollen sich nicht vermischen.

**Entscheidungen des Nutzers** (Vorschlag gilt, wenn er beim Go nichts anderes sagt):

| Frage | Vorschlag |
|---|---|
| Startseite: Weiterlernen, Playlisten, neue Übungen noch Beispieldaten | Daten anbinden ist eine eigene Karte. In diesem Epic nur das Layout |
| `/resources` und `/masterclasses` | Voll mobil wie die Kernseiten, in Phase 3c |
| `/toolbox/plans` | Nur Grundregeln (kein Überlauf, bedienbar), kein Feinschliff |
| Vereinslogo für das App-Icon | Datei vom Nutzer. Bis dahin der Pokal auf Navy wie in der Sidebar |
| Wo testet der Nutzer am echten Handy? | Testadresse mit HTTPS, eigener Datenbank und Clerk-Testinstanz. Port 3100 lauscht nur auf `127.0.0.1` und hat keinen echten Login, das bleibt so. Android geht ersatzweise über USB-Portweiterleitung in Chrome, ein iPhone nicht |
| Graue Texte in `muted` (`#838ba1`) haben auf Weiß nur rund 3,4:1, WCAG AA verlangt 4,5:1 | `slate` für Text, auch auf Desktop. Ohne Zustimmung bleibt Desktop unverändert und es gilt nur mobil |
| Admin am Handy | Review und Dashboard voll, Inhalte und Coaches als Kartenliste, Auswertung und Einstellungen nur bedienbar |

## 4. Festgelegte Lösungen

### Ansichten
Tailwind-Standard, keine neuen Breakpoints. Mobile-first schreiben.

| Ansicht | Bereich | Navigation |
|---|---|---|
| Mobile | unter 768 px | kompakte Top-Bar und Bottom Navigation |
| Tablet | `md`, 768 bis 1023 px | Navigationsleiste links, 80 px, Icons mit kurzem Label |
| Desktop | `lg`, ab 1024 px | heutige Sidebar und Kopfzeile |

- **Tablet quer (1024 × 768)** bekommt das Desktop-Layout, Sidebar anfangs eingeklappt, wenn `pointer: coarse` gilt. Das ist die Grenze zwischen Tablet und Desktop, nicht beides zugleich.
- **Handy quer** (ab 768 px breit, unter 500 px hoch) bekommt die Leiste links statt der Bottom Navigation, scrollbar und mit seitlichen Safe Areas. Schmalere Handys quer behalten eine niedrigere Bottom Navigation mit mindestens 44 px.
- Mindestens 44 × 44 px gilt unter `lg` und bei `pointer: coarse` in jeder Breite. Desktop mit Maus darf dichter bleiben.
- Container Queries nur, wo die eingeklappte Sidebar die Spaltenzahl ändert (Karten-Grids).

### Navigation
- **Bottom Navigation:** Start, Drills, Pläne, Playlists, Mehr. Aktiver Punkt mit Farbe und Indikator, `aria-current="page"`, auch auf Unterseiten aktiv.
- **Mehr** als Bottom Sheet: Profil, Resources, Fortbildungen, Verwaltung (nur `CAN_ADMIN`), Abmelden.
- **Einreichen** bleibt als Plus in der Top-Bar (nur `CAN_UPLOAD`).
- Eine gemeinsame Liste der Navigationspunkte für Sidebar, Leiste und Bottom Navigation. Rechte nur über `useRole().can`.
- Top-Bar mobil: Titel, auf Unterseiten Zurück, dazu Suche als Icon. Die Glocke hat keine Funktion und entfällt mobil.
- Wartungsmodus, Ankündigung und Login-Seiten in `AppShell` funktionieren weiter und werden nicht verdeckt.

### Scrollen
**Das Fenster scrollt, nicht ein innerer Bereich.** Top-Bar `sticky`, Bottom Navigation `fixed`. Sonst brechen Scroll-Wiederherstellung von Next, sticky Filterleiste, Schatten der Kopfzeile und der Tipp auf die iOS-Statusleiste. Für Tab-Wechsel die Position je Tab in `sessionStorage` merken, Tipp auf den aktiven Tab scrollt nach oben. `overscroll-behavior` nur im Standalone-Modus einschränken.

### Dialoge
- Unter `md` werden die bestehenden `<dialog>` per CSS zum Bottom Sheet, ab `md` bleiben sie zentriert. Eine gemeinsame Klasse nach dem Muster der `FilterBar`.
- Bildschirmfüllend mobil: `DrillDialog`, `SubmitContentModal`, `DrillPickerModal`.
- `DrillDialog` schließt über Zurück, das bleibt. Die Warnung bei ungespeicherten Änderungen bleibt überall erhalten.
- Kein Schließen durch Ziehen.

### PWA
- `app/manifest.ts` und `appleWebApp` in den Metadaten, `viewport` mit `viewportFit: "cover"`. Zoom bleibt erlaubt.
- Icons als **PNG-Dateien mit Endung** in 192, 512, 512 maskable und 180 (Apple). Generierte Icon-Routen ohne Endung (`/icon`, `/apple-icon`) würde `proxy.ts` sperren.
- Vor der Umsetzung die Next-Doku zu Manifest und Viewport lesen.

### Bedienung
- Skip-Link zum Inhalt, sichtbarer Fokus, `aria-label` an Icon-Knöpfen, `scroll-padding` passend zu den Leisten.
- Auf Navigation und Knöpfen `touch-action: manipulation`, `user-select: none`, eigener `:active`-Zustand statt blauem Tap-Highlight.
- Formulare mit passendem `type`, `inputmode`, `autocomplete` und `enterkeyhint`, sichtbare Labels, Fehler direkt am Feld.
- Bestehende Umschalter (Ansicht, Zeitraum, Kalender) als Segmented Control. Aktionsmenüs mobil als Bottom Sheet, einfache Auswahlfelder bleiben natives `<select>`.
- Animationen 150 bis 300 ms, nur `transform` und `opacity`, `prefers-reduced-motion` beachten.

### Übergänge
Am Ende von Phase 3, einzeln abschaltbar: kurzer Fade über `experimental.viewTransition`. Die Funktion ist in Next 16 experimentell. Nur behalten, wenn der Hänger nicht häufiger wird und sich die iOS-Zurück-Geste nicht doppelt animiert. Sonst weglassen und im Bericht nennen. Kein `framer-motion`.

### Tokens
- In `app/globals.css` unter `@theme`: Schriftstufen, z-Ebenen, Höhen der Leisten. Abstände, Radien und Schatten kommen aus Tailwind. Nur anlegen, was mehrfach gebraucht wird.
- Markenfarben unverändert. Graue Texte nach der Entscheidung in Abschnitt 3.
- Fließtext mobil und Eingabefelder mindestens 16 px, Zusatzangaben mindestens 12 px. Desktop darf 14 px behalten.
- Bausteine für Button, Karte und Feld erst zusammenfassen, wenn die Stelle ohnehin geändert wird.

### Inhalte
- Tabellen in `AdminContentTable` und `AdminUserTable` werden unter `md` zu Karten, Mehrfachauswahl und Aktionen bleiben.
- Vorschaubilder sind `unoptimized`. Mindestens `loading="lazy"` und festes Seitenverhältnis. Verkleinern nur, wenn es ohne Eingriff in R2 geht, sonst als offener Punkt.
- `CustomVideoPlayer`: `playsInline`, Bedienelemente 44 px, Vollbild auch auf dem iPhone, Querformat.
- Trainingsplan in der Halle: große Schrift, ohne Hover und ohne Ziehen lesbar.
- `loading.tsx` für Playlists, Pläne und Verwaltung, dazu `app/error.tsx` und `app/not-found.tsx`. Leere Zustände mit Icon, Satz und Aktion.
- Hover-Effekte sind erlaubt, Funktionen nur per Hover nicht.
- Desktop: gemeinsamer Container statt vier Breiten. Karten-Grids mit mehr Spalten ab 1536 px, Lesetext höchstens etwa 70 Zeichen breit.

## 5. Ablauf

Jede Phase ist eine eigene Sitzung: am Ende Commit, `handoff`, `/clear`.

| Phase | Inhalt | Fertig, wenn |
|---|---|---|
| 0 Messen | Skript `e2e/responsive.e2e.ts`, Ausgangsbilder, Probleme je Ansicht | Bericht liegt vor, App-Code unverändert |
| 1 Plan | `docs/responsive/RESPONSIVE_PLAN.md`: Dateien, Reihenfolge, Risiken, Abweichungen von Abschnitt 4 | **STOPP, auf „Go“ warten** |
| 2 Fundament | Tokens, Viewport, Manifest, Icons, Fehlerseiten | Desktop unverändert bis auf genannte Kontrast-Änderungen |
| 3a Shell | Top-Bar, Bottom Navigation, Mehr, Scrollposition, Dialoge | alle Seiten erreichbar, nichts verdeckt |
| 3b Kernseiten | Drills, Drill-Ansicht, Pläne, Playlists, Einreichen, Profil | Abläufe A bis C am Handy durchgespielt |
| 3c Rest | Verwaltung, Resources, Fortbildungen, Entwürfe, Übergänge | Regeln aus Abschnitt 4 erfüllt |
| 4 Tablet | Leiste, zwei Spalten | Hoch- und Querformat geprüft |
| 5 Desktop | Container, Grids, große Breiten | Sweep grün |
| 6 Abschluss | Review, Fehler, Bericht | Abschnitt 6 belegt |

**Nach 3b anhalten:** Der Nutzer testet auf einem echten Handy (Weg siehe Abschnitt 3), bevor es weitergeht.

Bestehende Komponenten erweitern. Neu nur `BottomNav` und, falls nötig, eine Datei für die gemeinsame Navigationsliste. Keine neuen Laufzeit-Pakete. `axe-core` als Dev-Abhängigkeit vorher ankündigen. Datenbank, Server Actions und `proxy.ts` bleiben unberührt.

## 6. Prüfen

**Umgebung:** nur die Testumgebung, nie `.env`. Nach jeder Änderung `bash .claude/scripts/testumgebung.sh`, dann Server `test` (Port 3100). Nutzer über das Cookie `as`, mindestens `coach` und `admin`. Typen, Lint und Tests übernimmt der Stop-Hook.

**Größen:** 320×640, 390×844, 844×390, 768×1024, 1024×768, 1440×900, 2560×1440. Unter 1024 px mit `isMobile` und `hasTouch`.

`e2e/responsive.e2e.ts` mit `playwright-core` und `node:test`, bleibt als Regressionstest:
1. Kein horizontales Überlaufen, jede Seite und Größe. Zusätzlich 1024 bis 2560 px in 100-px-Schritten auf Drills, Plänen, Playlists und Verwaltung.
2. Touch-Ziele mindestens 44 × 44 px. Ausnahmen stehen mit Grund im Test, zum Beispiel Links im Fließtext.
3. Letztes Element jeder Seite nicht von der Bottom Navigation verdeckt.
4. Manifest und Icons vorhanden, Pflichtangaben vollständig. Die Testumgebung läuft ohne `proxy.ts`, deshalb zusätzlich ein kleiner Test in `lib/`, der das `matcher`-Muster aus `proxy.ts` gegen die Adressen von Manifest und Icons prüft.
5. `axe-core`: keine neuen kritischen oder schweren Verstöße.
6. Keine neuen Konsolenfehler.

Dazu `pnpm test:e2e` und einmal `next build` über `test-prod`. Lighthouse nur für Leistung, vorher und nachher auf `/drills` und einem Drill gegen `test-prod`. Eine PWA-Prüfung hat Lighthouse nicht mehr.

**Screenshots:** vollständige Sätze nach `docs/responsive/shots/`, in `.gitignore` eintragen. Ins Repository kommen höchstens zwölf Vergleichsbilder.

**Kann Claude hier nicht prüfen, macht der Nutzer am Gerät:** iPhone mit Safari und Homescreen (Statusleiste, Notch, Tastatur, Zurück-Geste, Video-Vollbild, PDF-Download), Android mit Chrome, echter Clerk-Login in der installierten App, echter Upload. Die Installation braucht eine HTTPS-Adresse. Im Bericht als „nicht geprüft“ führen, bis der Nutzer es bestätigt.

**Review:** Agent `reviewer` nach 3b und am Ende, gegen Plan und diesen Auftrag, nur Funktion, Layout und Bedienbarkeit. Höchstens zwei Runden.

## 7. Abschluss

`docs/responsive/REPORT.md`, höchstens zwei Seiten: Änderungen, Entscheidungen, Ergebnis je Seite und Größe, Befehle mit Ausgabe, Desktop-Änderungen mit Grund, nicht Geprüftes, offene Punkte. Navigation und Scroll-Entscheidung als ADR. `docs/ARCHITECTURE.md`, `docs/KARTEN.md` und `docs/PROBLEME.md` nachziehen.

**Fertig heißt:** Abläufe A bis C gehen am Handy mit einer Hand, alle Prüfungen aus Abschnitt 6 sind grün und belegt, der Nutzer hat iPhone und Android bestätigt.

## Anhang: Vorbilder

Nur Muster, keine Inhalte oder Marken. Blindside: Aufteilung in wenige Kernbereiche. By Any Means Coaches: App-Gefühl auf dem Homescreen, aber ohne dessen Zoom-Sperre. Transforming Basketball: Karten mit Bild und kurzem Titel. Höchstens ein kurzer Blick in Phase 1, Gesperrtes überspringen.
