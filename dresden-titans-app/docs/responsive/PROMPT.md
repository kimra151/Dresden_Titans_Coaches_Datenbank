# Epic 7 – Mobile App-Gefühl, Tablet-Ansicht, fluider Desktop

Auftrag für den Coaches Vault der Dresden Titans. `CLAUDE.md` und `.claude/rules/` gelten, hier steht nur, was darüber hinausgeht.

**So startet jede Sitzung:** „Lies `docs/responsive/PROMPT.md` und arbeite Phase X ab.“ Ab Phase 2 zusätzlich `docs/responsive/RESPONSIVE_PLAN.md` lesen.

**Wer bestimmt was** (bei Widerspruch gilt die obere Zeile):

| Quelle | Zuständig für |
|---|---|
| Antworten des Nutzers, dann dieser Auftrag | Umfang, Navigation, Verhalten je Ansicht, Reihenfolge, Stopps |
| `docs/DESIGN.md` | Farben, Schriftstufen, Abstände, Ebenen, Verbote |
| `docs/PRODUCT.md` | Nutzer, Zweck, Abläufe A bis C |
| Skill `design` | Arbeitsweise beim Entwerfen, Bauen und Prüfen, ruft `impeccable` und `web-design-guidelines` auf |

Ponytail gilt für den Code, nicht für den Entwurf: wenig Code, aber keine Abstriche bei Aufbau, Zuständen und Feinschliff.

## 1. Ziel

1. **Mobile (höchste Priorität):** Auf dem Handy wirkt der Vault wie eine App: Bottom Navigation, Bottom Sheets, Skeletons, Safe Areas, installierbar auf dem Homescreen.
2. **Tablet:** eigene Ansicht mit schmaler Navigationsleiste und zwei Spalten.
3. **Desktop:** Identität, Navigation und Funktionen bleiben, das Layout ist von 1024 bis 2560 px sauber.

**Nutzer und Abläufe A bis C** stehen in `docs/PRODUCT.md`: A Drill finden und ansehen, B Trainingsplan in der Halle ablesen, C Drill zu Playlist oder Plan hinzufügen.

Im Zweifel entscheidet, was A bis C schneller macht.

**Nicht Teil des Epics:** Hero, Store-Badges, Newsletter, Social Proof, Footer, FAQ, Mega-Menü, Dark Theme, Service Worker, Offline, Push, neue Fachfunktionen, Logik-Umbauten.

## 2. Ausgangslage (gemessen am 14.12.2026, Testumgebung, Rolle admin; am Code abgeglichen 15.12.2026, Commit bb6a254)

- **Kein horizontales Überlaufen der Seite** auf 19 Routen bei 320, 390, 844 (quer), 768, 1024, 1440 und 2560 px. Nicht erfasst: Inhalte, die in inneren Containern abgeschnitten werden, und `/practice-plans/[id]`.
- **Touch-Ziele sind das Hauptproblem.** Elemente unter 44 px bei 390 px Breite: `/drills` 18 von 21, `/practice-plans` 18 von 18, `/masterclasses` 16 von 16, `/admin/content` 137 von 142. Grobe Zählung ohne vergrößerte Trefferflächen und vor bb6a254 (Kopfzeile und Menü haben seitdem 44 px), in Phase 0 neu messen.
- **Navigation:** unter 1024 px nur Hamburger mit Schublade (`features/shell/components/Sidebar.tsx`), keine Tablet-Ansicht.
- **Ladezustände** gibt es nur für Drills, Resources und Fortbildungen. `error.tsx`, `not-found.tsx`, Manifest und App-Icons fehlen ganz.
- **Schon vorhanden, wiederverwenden:** Sprunglink, Fokusring, `page-container` (1400 px), Brotkrumen ab `lg` (`shared/lib/breadcrumbs.ts`, liefert auch Titel für die Top-Bar), eingeklappte Sidebar mit 80 px, natives `<dialog>` in allen Dialogen, fertiges Bottom Sheet in `features/drills/components/FilterBar.tsx`, Skeletons in `features/drills/components/skeletons.tsx`, `tailwindcss-animate`, Drag-Griffe mit `touch-none` in Plänen und Playlists.
- **Breakpoints sind einheitlich** (nur Tailwind-Standard). Uneinheitlich sind Schriftgrößen (141 feste Werte wie `text-[9px]`) und die Breiten von Formular- und Detailseiten. Verläufe stehen noch in fünf Dateien, darunter Startseite und Sidebar.
- **Seit der Messung neu gebaut, Zahlen dort veraltet:** `/resources` und `/masterclasses` laufen mit echten Daten (Liste, Detailseite `[id]`, Pflege nur für Admins, PDF-Upload, „Gesehen“ bei Fortbildungen, `features/resources/components/`). Die Startseite `/` zeigt echte Begrüßung und Trainingspläne.
- **Noch Entwürfe mit Beispieldaten:** auf `/` die Bereiche „Weiterlernen“, „Meine Playlisten“ und „Neue Übungen“; `/toolbox/plans` ganz.
- **Nur per Hover sichtbar:** Löschen in `app/toolbox/plans/page.tsx:256` (`opacity-0 group-hover:opacity-100`). Resources und Fortbildungen in Phase 0 neu prüfen. `features/admin/components/ReviewBoard.tsx` zieht mit HTML5-Drag, das auf Touch nicht zuverlässig geht, dort müssen die Knöpfe reichen.

## 3. Vor dem Start

1. Arbeitsverzeichnis sauber. Am 15.12. sind die Design-Werkzeuge und `components/ui/` noch nicht committet, ohne sie fehlt dem neuen Branch die Grundlage. Dann anhalten und den Nutzer nach dem Commit fragen.
2. Eigener Branch `epic-7-mobile`. Ein Commit je Phase, nicht pushen.
3. Erledigt: Der Hänger beim Neuladen ist mit Next 16.5.1 behoben (nur in der Testumgebung gemessen). Tote Links sind bereinigt, `/movement` und `/workouts` sind aus der Sidebar entfernt und kommen nicht in die mobile Navigation.
4. Empfohlen: Die echte Datenbank ist vor Phase 3 migriert und eine HTTPS-Testadresse steht, sonst lässt sich nach 3b nicht am Handy testen. Fehler aus Migration und Umbau sollen sich nicht vermischen.
5. Der Nutzer hat `docs/PRODUCT.md` gegengelesen, spätestens vor Phase 1. `impeccable` richtet Entwürfe danach aus.

**Entscheidungen des Nutzers** (Vorschlag gilt, wenn er beim Go nichts anderes sagt). Ausnahme: Zeilen mit „Ohne Zustimmung“ ändern das Aussehen am Desktop und brauchen ein ausdrückliches Ja. Beim Go einzeln danach fragen:

| Frage | Vorschlag |
|---|---|
| Startseite: Weiterlernen, Playlisten, neue Übungen noch Beispieldaten | Daten anbinden ist eine eigene Karte. In diesem Epic nur das Layout |
| `/resources` und `/masterclasses` | Voll mobil wie die Kernseiten, in Phase 3c |
| `/toolbox/plans` | Nur Grundregeln (kein Überlauf, bedienbar), kein Feinschliff |
| Vereinslogo für das App-Icon | Datei vom Nutzer. Bis dahin der Pokal auf Navy wie in der Sidebar |
| Wo testet der Nutzer am echten Handy? | Testadresse mit HTTPS, eigener Datenbank und Clerk-Testinstanz. Port 3100 lauscht nur auf `127.0.0.1` und hat keinen echten Login, das bleibt so. Android geht ersatzweise über USB-Portweiterleitung in Chrome, ein iPhone nicht |
| Graue Texte in `muted` (`#838ba1`) haben auf Weiß nur rund 3,4:1, WCAG AA verlangt 4,5:1 | `slate` für Text, auch auf Desktop. Ohne Zustimmung bleibt Desktop unverändert und es gilt nur mobil |
| Sidebar am Desktop verstößt gegen `docs/DESIGN.md` (Verlauf, gesperrte Großbuchstaben, Schrift unter 12 px) | Beim Umbau in 3a mit angleichen, Aufbau und Punkte bleiben. Ohne Zustimmung nur die gemeinsame Liste einbauen |
| Andere Seiten am Desktop | Verbote aus `docs/DESIGN.md` gelten für jede Ansicht, die ohnehin umgebaut wird, auch in der Desktop-Breite. Kein eigener Durchgang für den Rest |
| Datumsfelder in den Plänen | Bleiben nativ, am Handy ist das Auswahlrad schneller. `DatePicker` nur, wenn der Nutzer ihn am Desktop will |
| Admin am Handy | Review und Dashboard voll, Inhalte und Coaches als Liste mit mehrzeiligen Einträgen, Auswertung und Einstellungen nur bedienbar |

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
- **Die Schublade entfällt.** Mit Bottom Navigation und Leiste braucht sie niemand mehr: Menüknopf in `Header`, mobiler Teil der `Sidebar` und zugehöriger Zustand in `AppShell` (`isMobileSidebarOpen`, `inert`, Escape, Fokus-Rückgabe) werden gelöscht. Die Tablet-Leiste entsteht aus der eingeklappten Sidebar, nicht als neue Komponente.
- **Mehr** als Bottom Sheet: Profil, Resources, Fortbildungen, Verwaltung (nur `CAN_ADMIN`), Abmelden.
- **Einreichen** bleibt als Plus in der Top-Bar (nur `CAN_UPLOAD`).
- Eine gemeinsame Liste der Navigationspunkte für Sidebar, Leiste und Bottom Navigation. Rechte nur über `useRole().can`.
- Top-Bar mobil: Titel, auf Unterseiten Zurück, dazu Suche als Icon. Das Profilbild wandert mobil nach „Mehr“.
- Wartungsmodus, Ankündigung und Login-Seiten in `AppShell` funktionieren weiter und werden nicht verdeckt.

### Scrollen
**Das Fenster scrollt, nicht ein innerer Bereich.** Top-Bar `sticky`, Bottom Navigation `fixed`. Sonst brechen Scroll-Wiederherstellung von Next, sticky Filterleiste, Schatten der Kopfzeile und der Tipp auf die iOS-Statusleiste. Für Tab-Wechsel die Position je Tab in `sessionStorage` merken, Tipp auf den aktiven Tab scrollt nach oben. `overscroll-behavior` nur im Standalone-Modus einschränken.

### Dialoge
- Unter `md` werden die bestehenden `<dialog>` per CSS zum Bottom Sheet, ab `md` bleiben sie zentriert. Eine gemeinsame Klasse nach dem Muster der `FilterBar`.
- Bildschirmfüllend mobil: `DrillDialog`, `SubmitContentModal`, `DrillPickerModal`.
- `DrillDialog` schließt über Zurück, das bleibt. Die Warnung bei ungespeicherten Änderungen bleibt überall erhalten.
- Kein Schließen durch Ziehen. Kein Sheet, Drawer oder Dialog aus shadcn/ui.
- `Combobox` aus `components/ui/` nur für Auswahlen ab etwa zehn Einträgen, welche das sind, steht im Plan. In einem Bottom Sheet muss ihr Popup über dem Sheet liegen und bei offener Tastatur erreichbar bleiben.

### PWA
- `app/manifest.ts` und `appleWebApp` in den Metadaten, `viewport` mit `viewportFit: "cover"`. Zoom bleibt erlaubt.
- Icons als **PNG-Dateien mit Endung** in 192, 512, 512 maskable und 180 (Apple). Generierte Icon-Routen ohne Endung (`/icon`, `/apple-icon`) würde `proxy.ts` sperren.
- Vor der Umsetzung die Next-Doku zu Manifest und Viewport lesen.

### Bedienung
- Fokus, `aria-label` und Tippflächen nach `docs/DESIGN.md`. Der Sprunglink funktioniert weiter, `scroll-padding` passend zu den Leisten.
- Auf Navigation und Knöpfen `touch-action: manipulation`, `user-select: none`, eigener `:active`-Zustand statt blauem Tap-Highlight.
- Formulare mit passendem `type`, `inputmode`, `autocomplete` und `enterkeyhint`, sichtbare Labels, Fehler direkt am Feld.
- Bestehende Umschalter (Ansicht, Zeitraum, Kalender) als Segmented Control. Aktionsmenüs mobil als Bottom Sheet, einfache Auswahlfelder bleiben natives `<select>`.
- Animationen 150 bis 300 ms, nur `transform` und `opacity`, `prefers-reduced-motion` beachten.

### Übergänge
Am Ende von Phase 3, einzeln abschaltbar: kurzer Fade über `experimental.viewTransition`. Die Funktion ist in Next 16 experimentell. Nur behalten, wenn der Hänger nicht häufiger wird und sich die iOS-Zurück-Geste nicht doppelt animiert. Sonst weglassen und im Bericht nennen. Kein `framer-motion`.

### Tokens
- Schriftstufen, Radien, Schatten und Ebenen stehen in `docs/DESIGN.md`, keine eigenen anlegen. Neu in `app/globals.css` nur die Höhen von Top-Bar und Bottom Navigation samt Safe Area.
- Ebenen: Bottom Navigation und Tablet-Leiste `z-30` wie die Kopfzeile. Sheets sind native `<dialog>` und liegen von selbst darüber. Mit der Schublade entfällt `z-40`. `z-50` bleibt, unter anderem für die Popups aus `components/ui/`. In `docs/DESIGN.md` nachtragen.
- Markenfarben unverändert. Graue Texte nach der Entscheidung in Abschnitt 3.
- Fließtext mobil und Eingabefelder `text-base`, Zusatzangaben mindestens `text-xs`. Desktop darf `text-sm` behalten.
- Bausteine für Button, Karte und Feld erst zusammenfassen, wenn die Stelle ohnehin geändert wird.

### Inhalte
- Tabellen in `AdminContentTable` und `AdminUserTable` werden unter `md` zur Liste: ein mehrzeiliger Eintrag je Zeile, getrennt durch Linien, keine Karten. Mehrfachauswahl und Aktionen bleiben.
- Vorschaubilder sind `unoptimized`. Mindestens `loading="lazy"` und festes Seitenverhältnis. Verkleinern nur, wenn es ohne Eingriff in R2 geht, sonst als offener Punkt.
- `CustomVideoPlayer`: `playsInline`, Bedienelemente 44 px, Vollbild auch auf dem iPhone, Querformat.
- Trainingsplan in der Halle: `text-xl` und `text-3xl` für Ablauf und Minuten, ohne Hover und ohne Ziehen lesbar.
- `loading.tsx` für Playlists, Pläne und Verwaltung, dazu `app/error.tsx` und `app/not-found.tsx`. Leere Zustände mit Icon, Satz und Aktion.
- Hover-Effekte sind erlaubt, Funktionen nur per Hover nicht.
- Desktop: Listen und Übersichten nutzen `page-container`, Formulare und Detailseiten höchstens zwei schmalere Breiten. Drills und Playlists bleiben Karten-Grids, weil jede Karte ein eigenes Ziel ist, mit mehr Spalten ab 1536 px. Dafür `page-container` dort verbreitern und in `docs/DESIGN.md` nachtragen, Lesetext höchstens etwa 70 Zeichen breit.

## 5. Ablauf

Jede Phase ist mindestens eine eigene Sitzung: am Ende Commit, `handoff`, `/clear`. Wird es eng, auch mitten in der Phase mit `handoff` trennen, vor allem in 3a und 3b.

| Phase | Inhalt | Fertig, wenn |
|---|---|---|
| 0 Messen | Skript `e2e/responsive.e2e.ts`, Ausgangsbilder, Probleme je Ansicht | Bericht liegt vor, App-Code unverändert |
| 1 Plan und Entwurf | `docs/responsive/RESPONSIVE_PLAN.md`: Dateien, Reihenfolge, Risiken, Abweichungen von Abschnitt 4, dazu die Entwürfe (siehe unten) | **STOPP, auf „Go“ warten** |
| 2 Fundament | Leistenhöhen, Viewport, Manifest, Icons, Fehlerseiten | Desktop unverändert bis auf genannte Kontrast-Änderungen |
| 3a Shell | Top-Bar, Bottom Navigation, Mehr, Scrollposition, Dialoge | alle Seiten erreichbar, nichts verdeckt |
| 3b Kernseiten | Drills, Drill-Ansicht, Pläne, Playlists, Einreichen, Profil | Abläufe A bis C am Handy durchgespielt |
| 3c Rest | Verwaltung, Resources, Fortbildungen, Entwürfe, Übergänge | Regeln aus Abschnitt 4 erfüllt |
| 4 Tablet | Leiste, zwei Spalten | Hoch- und Querformat geprüft |
| 5 Desktop | Container, Grids, große Breiten | Sweep grün |
| 6 Abschluss | Review, Fehler, Bericht | Abschnitt 6 belegt |

**Nach 3b anhalten:** Der Nutzer testet auf einem echten Handy (Weg siehe Abschnitt 3), bevor es weitergeht.

### Entwerfen: einmal, gebündelt in Phase 1
Der Skill `design` hält nach jedem Entwurf an. Damit das Epic nicht an jeder Seite stoppt, fallen alle Entwurfsentscheidungen in Phase 1:
- **Je drei Varianten** nach Schritt 2 des Skills, nur für drei Ansichten: App-Rahmen am Handy (Top-Bar, Bottom Navigation, „Mehr“), Trainingsplan in der Halle, Drill-Liste mit Drill-Ansicht. Die Vorgaben aus Abschnitt 4 stehen fest, die Varianten unterscheiden sich innerhalb davon.
- Alle übrigen Ansichten leiten sich daraus ab, je zwei bis drei Sätze im Plan.
- Fragen aus `shape` zuerst aus `docs/PRODUCT.md` und diesem Auftrag beantworten. Vorbilder stehen im Anhang. Nur Fehlendes fragen, zusammen mit den Entscheidungen aus Abschnitt 3.
- Screenshots, Empfehlung und Plan gehen gemeinsam an den Nutzer, ein „Go“ mit seiner Wahl gilt für alles. Die gewählten HTML-Entwürfe nach `docs/responsive/entwuerfe/` legen, das Scratchpad überlebt die Sitzung nicht. In Phase 6 löschen.

**Ab Phase 2** beginnt der Skill bei Schritt 3, kein neuer Stopp für Varianten. Nur wenn sich ein Entwurf nicht umsetzen lässt, anhalten. Tippflächen, Feldtypen, Lazy Loading und Ähnliches laufen als „Kleine Änderung“.

### Wer macht was
| Aufgabe | Wer |
|---|---|
| Entwurf, Plan, Fehlersuche, Ansehen im Browser | Hauptsitzung |
| Fundstellen über mehr als drei Dateien (Hover-Funktionen, `muted`-Texte, feste Schriftgrößen) | `scout` |
| Beschlossene Änderung in mehr als zwei Dateien | `umsetzer`, nie zwei auf denselben Dateien |
| Messlauf, Browser-Tests, `next build` | `test-runner` |
| Prüfung des Diffs | `reviewer` |

Subagents kennen weder Gespräch noch Skills. Ein Auftrag an `umsetzer` nennt deshalb Entwurfsdatei, Abschnitt im Plan, betroffene Dateien, Grenzen, Fertig-Kriterium und `docs/DESIGN.md` als Pflichtlektüre. Das Ergebnis sieht sich die Hauptsitzung selbst im Browser an.

Bestehende Komponenten erweitern. Neu nur `BottomNav` und, falls nötig, eine Datei für die gemeinsame Navigationsliste. Keine neuen Laufzeit-Pakete. `axe-core` als Dev-Abhängigkeit vorher ankündigen. Datenbank, Server Actions und `proxy.ts` bleiben unberührt.

## 6. Prüfen

**Reihenfolge je Phase ab 2:**
1. Geänderte Ansichten ansehen und mit `critique` verbessern (Schritt 4 des Skills). Breiten 390, 768 und 1440 px statt der 375 aus dem Skill, damit die Bilder zum Messlauf passen.
2. Schritt 5 des Skills auf die geänderten Dateien: Suche nach Verboten, Detektor, `audit`, `web-design-guidelines`. Jeder Treffer ist behoben oder begründet.
3. `e2e/responsive.e2e.ts` über alle Größen unten.
4. Nach 3a, 3b und am Ende der `reviewer`.

Danach Commit. Aussehen prüfen die Punkte 1 und 2, messbare Regeln Punkt 3, Funktion und Rechte Punkt 4. Nichts doppelt prüfen.

**Umgebung:** nur die Testumgebung, nie `.env`. Nach jeder Änderung `bash .claude/scripts/testumgebung.sh`, dann Server `test` (Port 3100). Nutzer über das Cookie `as`, mindestens `coach` und `admin`. Typen, Lint und Tests übernimmt der Stop-Hook.

**Größen:** 320×640, 390×844, 844×390, 768×1024, 1024×768, 1440×900, 2560×1440. Unter 1024 px mit `isMobile` und `hasTouch`.

`e2e/responsive.e2e.ts` mit `playwright-core` und `node:test`, bleibt als Regressionstest:
1. Kein horizontales Überlaufen, jede Seite und Größe. Zusätzlich 1024 bis 2560 px in 100-px-Schritten auf Drills, Plänen, Playlists und Verwaltung.
2. Touch-Ziele mindestens 44 × 44 px. Ausnahmen stehen mit Grund im Test, zum Beispiel Links im Fließtext.
3. Letztes Element jeder Seite nicht von der Bottom Navigation verdeckt.
4. Manifest und Icons vorhanden, Pflichtangaben vollständig. Die Testumgebung läuft ohne `proxy.ts`, deshalb zusätzlich ein kleiner Test in `lib/`, der das `matcher`-Muster aus `proxy.ts` gegen die Adressen von Manifest und Icons prüft.
5. `axe-core`: keine neuen kritischen oder schweren Verstöße.
6. Keine neuen Konsolenfehler.

Während einer Phase nur diese Datei laufen lassen, vor dem Commit einmal `pnpm test:e2e` (enthält sie). In Phase 6 alles zusätzlich gegen `test-prod`, dabei läuft auch `next build`. Lighthouse nur für Leistung, vorher und nachher auf `/drills` und einem Drill gegen `test-prod`. Eine PWA-Prüfung hat Lighthouse nicht mehr.

**Screenshots:** vollständige Sätze nach `docs/responsive/shots/`, in `.gitignore` eintragen. Ins Repository kommen höchstens zwölf Vergleichsbilder.

**Kann Claude hier nicht prüfen, macht der Nutzer am Gerät:** iPhone mit Safari und Homescreen (Statusleiste, Notch, Tastatur, Zurück-Geste, Video-Vollbild, PDF-Download), Android mit Chrome, echter Clerk-Login in der installierten App, echter Upload. Die Installation braucht eine HTTPS-Adresse. Im Bericht als „nicht geprüft“ führen, bis der Nutzer es bestätigt.

**Review:** gegen Plan und diesen Auftrag. Nach 3a geht es um die Rechte in der gemeinsamen Navigationsliste, um Wartungsmodus und Login-Seiten, sonst um Funktion und Rechte. Bedienbarkeit decken die Punkte 2 und 3 ab. Höchstens zwei Runden je Review.

## 7. Abschluss

`docs/responsive/REPORT.md`, höchstens zwei Seiten: Änderungen, Entscheidungen, Ergebnis je Seite und Größe, Befehle mit Ausgabe, Desktop-Änderungen mit Grund, nicht Geprüftes, offene Punkte. Navigation und Scroll-Entscheidung als ADR (Skill `adr`). In ADR 0008 nachtragen, ob `components/ui/` genutzt wird, sonst Ordner und Pakete zum Entfernen vorschlagen. `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/KARTEN.md` und `docs/PROBLEME.md` nachziehen.

**Fertig heißt:** Abläufe A bis C gehen am Handy mit einer Hand, jede umgebaute Ansicht besteht den Austauschtest aus `docs/DESIGN.md`, alle Prüfungen aus Abschnitt 6 sind grün und belegt, der Nutzer hat iPhone und Android bestätigt.

## Anhang: Vorbilder

Nur Muster, keine Inhalte oder Marken. Blindside: Aufteilung in wenige Kernbereiche. By Any Means Coaches: App-Gefühl auf dem Homescreen, aber ohne dessen Zoom-Sperre. Transforming Basketball: Karten mit Bild und kurzem Titel. Höchstens ein kurzer Blick in Phase 1, Gesperrtes überspringen.
