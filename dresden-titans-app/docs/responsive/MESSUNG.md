# Messung vor dem Umbau (Phase 0)

Stand: 15. Dezember 2026, Commit d488e4c, App-Code unverändert. Gemessen mit `e2e/responsive.e2e.ts` gegen die Testumgebung (Entwicklungsmodus, Chrome, Beispieldaten). Bilder und Einzelwerte liegen lokal in `docs/responsive/shots/0-vorher/`, nicht im Repo.

Wiederholen: Server `test` starten, dann `SHOTS=<name> caffeinate -is pnpm exec tsx --test e2e/responsive.e2e.ts`. Ohne `caffeinate` kann der Ruhezustand des Macs einen Lauf mit einer Zeitüberschreitung abbrechen.

## Das Wichtigste

1. **Die Breite stimmt schon.** Keine Seite läuft über, weder in den sieben Größen noch zwischen 1024 und 2560 px. Auch die vier geprüften Dialoge passen auf 390 px.
2. **Touch-Ziele bleiben das Hauptproblem.** Bei 390 px sind 374 von 678 Bedienelementen kleiner als 44 px, bei 768 px 426 von 717. Am stärksten betroffen: `/admin/content`, `/profile` (Coach) und `/admin/users`.
3. **Ein echter Überdeckungsfehler:** In `/toolbox/plans` klebt die Palette unter 1280 px beim Scrollen fest und liegt über dem Plan (`app/toolbox/plans/page.tsx:100`).
4. **Barrierefreiheit:** axe meldet in den Stufen „serious“ und „critical“ nur zu schwachen Farbkontrast.
5. **Für den Homescreen fehlt alles:** kein Manifest, kein Apple-Icon, keine Themenfarbe. Es gibt nur `favicon.ico`.

## Summen je Größe

29 Seitenaufrufe je Größe (Coach 7, Admin 20, abgemeldet 2).

| Größe     | Touch-Ziele zu klein | Texte unter 12 px | Felder unter 16 px |
| --------- | -------------------- | ----------------- | ------------------ |
| 320×640   | 374 von 678          | 375               | 26                 |
| 390×844   | 374 von 678          | 375               | 26                 |
| 844×390   | 426 von 717          | 417               | 94                 |
| 768×1024  | 426 von 717          | 417               | 94                 |
| 1024×768  | 460 von 1125         | 618               | 94                 |
| 1440×900  | 465 von 1125         | 618               | 94                 |
| 2560×1440 | 465 von 1125         | 618               | 94                 |

Der Sprung bei den Feldern ab 844 px kommt von `text-base md:text-sm`: Ab 768 px Breite schrumpft die Schrift auf 14 px, auch im Suchfeld der Kopfzeile auf jeder Seite. Unter 16 px zoomt iOS beim Antippen in ein Feld hinein. Das trifft also iPads und Handys im Querformat.

## Je Ansicht

Touch-Ziele: zu klein / alle Bedienelemente. Kontrast: Zahl der Stellen laut axe.

| Ansicht               | Rolle | Touch Mobil (390) | Touch Tablet (768) | Desktop (1440) | Texte unter 12 px (390 / 768 / 1440) | Kontrast (390 / 1440) |
| --------------------- | ----- | ----------------- | ------------------ | -------------- | ------------------------------------ | --------------------- |
| `/`                   | Coach | 5/16              | 5/16               | 5/28           | 20 / 21 / 28                         | 19 / 25               |
| `/drills`             | Coach | 2/19              | 16/34              | 16/47          | 49 / 58 / 65                         | 1 / 8                 |
| `/playlists`          | Coach | 0/7               | 0/7                | 1/20           | 0 / 1 / 8                            | 9 / 16                |
| `/playlists/pl1`      | Coach | 12/18             | 12/18              | 14/32          | 0 / 1 / 8                            | 0 / 8                 |
| `/practice-plans`     | Coach | 14/19             | 14/19              | 15/32          | 0 / 1 / 8                            | 1 / 8                 |
| `/practice-plans/tp1` | Coach | 14/27             | 19/27              | 21/41          | 0 / 1 / 8                            | 0 / 8                 |
| `/profile`            | Coach | 52/58             | 52/58              | 53/71          | 48 / 49 / 56                         | 0 / 7                 |
| `/`                   | Admin | 5/14              | 5/14               | 5/29           | 15 / 16 / 24                         | 14 / 21               |
| `/drills`             | Admin | 3/20              | 17/35              | 17/51          | 49 / 58 / 66                         | 1 / 9                 |
| `/drills/d1`          | Admin | 8/9               | 8/9                | 8/9            | 2 / 2 / 2                            | 0 / 0                 |
| `/playlists`          | Admin | 0/5               | 0/5                | 1/21           | 0 / 1 / 9                            | 6 / 13                |
| `/playlists/new`      | Admin | 1/10              | 1/10               | 3/27           | 3 / 4 / 12                           | 8 / 17                |
| `/practice-plans`     | Admin | 14/17             | 14/17              | 15/33          | 0 / 1 / 9                            | 0 / 8                 |
| `/practice-plans/new` | Admin | 3/11              | 6/11               | 8/28           | 0 / 1 / 9                            | 0 / 9                 |
| `/resources`          | Admin | 0/31              | 0/31               | 1/47           | 7 / 8 / 16                           | 1 / 9                 |
| `/resources/r_vid1`   | Admin | 0/6               | 0/6                | 2/23           | 0 / 1 / 9                            | 0 / 9                 |
| `/masterclasses`      | Admin | 0/17              | 0/17               | 1/33           | 4 / 5 / 13                           | 1 / 9                 |
| `/masterclasses/c1`   | Admin | 0/7               | 0/7                | 2/24           | 0 / 1 / 9                            | 0 / 9                 |
| `/toolbox/plans`      | Admin | 3/15              | 2/15               | 4/31           | 4 / 5 / 13                           | 4 / 13                |
| `/profile`            | Admin | 5/11              | 5/11               | 6/27           | 5 / 6 / 14                           | 0 / 8                 |
| `/admin`              | Admin | 13/34             | 13/34              | 14/50          | 0 / 1 / 9                            | 0 / 8                 |
| `/admin/content`      | Admin | 130/138           | 139/143            | 144/162        | 0 / 1 / 9                            | 0 / 9                 |
| `/admin/reviews`      | Admin | 16/64             | 16/64              | 18/81          | 165 / 166 / 174                      | 1 / 10                |
| `/admin/reviews/d2`   | Admin | 7/15              | 7/15               | 10/33          | 4 / 5 / 13                           | 1 / 11                |
| `/admin/users`        | Admin | 51/58             | 59/62              | 61/79          | 0 / 1 / 9                            | 0 / 9                 |
| `/admin/analytics`    | Admin | 6/14              | 6/14               | 8/31           | 0 / 1 / 9                            | 0 / 9                 |
| `/admin/settings`     | Admin | 10/18             | 10/18              | 12/35          | 0 / 1 / 9                            | 0 / 9                 |

`/sign-in` und `/sign-up` fehlen in der Tabelle: Dort steht in der Testumgebung eine Attrappe, die Werte sagen nichts aus.

Dialoge bei 390 px: Drill-Fenster 8 von 9 zu klein, Filter 11 von 16 zu klein, Einreichen 1 von 8 zu klein, Drill-Auswahl 1 von 36 zu klein.

### Was das je Bereich heißt

- **Drills:** Auf dem Handy sind die Karten gut bedienbar. Zu klein sind die gespeicherten Filter (28 px hoch) und „Nächste Seite“ (40 px). Ab 844 px kommen kleine Filterelemente dazu.
- **Drill-Ansicht:** Schließen (40 px), Favorit und Teilen (42 px) verfehlen das Maß knapp, die Reiter Ablauf, Coaching Points und Fehler mit 36 px deutlich.
- **Trainingspläne:** Umschalter Woche/Monat/Liste 32 px hoch, Plus-Knöpfe je Tag 26 px.
- **Playlist-Detail:** Griff 38 px, Entfernen 36 px, Auswahl „Sichtbarkeit“ 32 px und unter 16 px Schrift. Bei 320 px werden Drill-Namen abgeschnitten.
- **Verwaltung:** Die Tabelle unter `/admin/content` und das Board unter `/admin/reviews` scrollen auf dem Handy quer. 25 Status-Felder haben unter 16 px Schrift.
- **Startseite:** Die meisten Kontrastfehler. Bei 1024 px sind Texte in „Weiterlernen“ abgeschnitten.
- **Resources und Fortbildungen:** Mobil ohne zu kleine Touch-Ziele.

## Alt gegen neu

Die alten Zahlen (Abschnitt 2 in `PROMPT.md`) waren eine grobe Zählung ohne vergrößerte Trefferflächen und vor bb6a254. Die neuen zählen die tatsächliche Trefferfläche, deshalb sind sie nicht direkt vergleichbar. Alle Werte bei 390 px.

| Seite                     | Alt         | Neu         |
| ------------------------- | ----------- | ----------- |
| `/drills` (Coach)         | 18 von 21   | 2 von 19    |
| `/practice-plans` (Coach) | 18 von 18   | 14 von 19   |
| `/masterclasses`          | 16 von 16   | 0 von 17    |
| `/admin/content`          | 137 von 142 | 130 von 138 |

## Ladeleistung

Lighthouse 13.8.0, nur Leistung, mobil gedrosselt, Produktions-Build (`test-prod`), als Coach, je drei Läufe, Median.

| Seite        | Wertung | LCP   | TBT   | CLS   | Übertragen |
| ------------ | ------- | ----- | ----- | ----- | ---------- |
| `/drills`    | 100     | 0,8 s | 40 ms | 0,002 | 380 KiB    |
| `/drills/d1` | 87      | 3,9 s | 80 ms | 0,027 | 381 KiB    |

Der erste Lauf auf `/drills` fiel mit 76 (TBT 1180 ms) heraus, vermutlich weil der Server frisch gestartet war. Die Drill-Ansicht ist langsam beim größten Element (LCP), in allen drei Läufen gleich. Die Beispieldaten haben keine echten Bilder und Videos, mit echten Daten werden die Werte schlechter.

## Befunde im Code

- **Nur per Hover sichtbar:** allein das Löschen in `app/toolbox/plans/page.tsx:256`, auch ohne Tastaturfokus. Resources und Fortbildungen haben keine solche Stelle.
- **Schriftgrößen:** 144 feste Größen, davon 43 unter 12 px. Die meisten in `app/page.tsx` (30) und `app/toolbox/plans/page.tsx` (17).
- **`text-muted` auf Text:** 16 eindeutige Stellen (`app/page.tsx` 11, `Sidebar.tsx` 3, `Header.tsx` 2).
- **Bilder:** 9 von 12 `<img>` laden ohne `loading="lazy"`.
- **Ziehen:** Das Review-Board nutzt HTML5-Drag, Knöpfe als Ersatz gibt es. Playlist und Plan haben Griff und Tastatur, aber keine Knöpfe für hoch und runter.
- **Lade- und Fehlerseiten:** `loading.tsx` nur für Drills, Resources und Fortbildungen. `error.tsx` und `not-found.tsx` fehlen.

## Konsole

- `/profile`: leeres Profilbild, kommt aus der Login-Attrappe.
- `/masterclasses/c1`: eine Datei mit Status 404 und gesperrte Skripte, nur auf der Seite mit dem eingebetteten Vimeo-Player. Vermutlich vom Player, nicht weiter untersucht.
- `/drills` und `/resources`: in manchen Läufen einzeln eine Hydration-Abweichung, 4 von 203 Seitenaufrufen, in späteren Messungen auch unter 1024 px und auf `/masterclasses`. In Phase 3b gezielt gesucht: 0 von 72 Aufrufen bei 390 und 1440 px. **Ursache offen**, zurzeit nicht nachstellbar.

## Was der Test hart prüft

Überlauf, Verdecktes am Seitenende und die Breite der Dialoge. Alles andere wird nur gemessen und in der Phase scharf geschaltet, die es behebt. `/toolbox/plans` steht beim Verdecken als bekannte Ausnahme in `KNOWN_COVERED`. Phase 3c behebt den Fehler und leert die Liste. Der Test sieht ihn nicht bei jedem Lauf, weil die Einblendung des Plans die Reihenfolge der Ebenen beeinflusst; von Hand ist er bei 390 px bestätigt.

Gegenprobe: Eine eingeschleuste feste Leiste am unteren Rand hat der Test auf 18 Seiten gemeldet.

## Nicht gemessen

Safari, echtes Handy, echter Login mit Clerk (samt Konto-Menü), echte Uploads, Screenreader. `axe-core` ist seit dem 15.12.2026 eine eigene Dev-Abhängigkeit. Schwere und kritische Verstöße außer Kontrast lassen den Browser-Test fehlschlagen.
