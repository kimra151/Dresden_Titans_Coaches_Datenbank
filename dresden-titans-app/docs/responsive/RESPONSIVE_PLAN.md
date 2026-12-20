# Epic 7: Plan und Entwurf (Phase 1)

Grundlage sind `PROMPT.md` (Auftrag), `MESSUNG.md` (Ausgangslage) und `docs/DESIGN.md`. App-Code ist in dieser Phase unverändert. Phase 2 beginnt erst nach dem „Go“.

## 1. Befunde aus dem Code

- **Trainingsplan:** `/practice-plans/[id]` öffnet immer den Editor (`PracticePlanBuilder`). Am Handy füllt das Formular den ersten Bildschirm, der Ablauf beginnt darunter. Aufbau und Coaching Points sind auf je zwei Zeilen gekürzt. Ablesen in der Halle geht so nicht.
- **Drill-Ansicht:** Ablauf, Coaching Points und Fehler liegen unter Video, Autor, Knöpfen, Eckdaten und Ziel. Am Handy sieht man davon im ersten Bildschirm eine Zeile.
- **Titel der Top-Bar:** `shared/lib/breadcrumbs.ts` nennt jede Detailseite nur „Details“.
- **Speicherleiste:** `PracticePlanBuilder` klebt sie mit `sticky bottom-3 z-20`. Die Bottom Navigation würde sie verdecken.
- **Bestand verstößt gegen `DESIGN.md`:** unter anderem `text-[13px]`, `text-[17px]`, `text-lg`, `text-2xl` und Überschriften in Großbuchstaben. Umgebaute Ansichten übernehmen das nicht.

## 2. Reihenfolge und Dateien

| Phase         | Inhalt                                                                                                                             | Dateien                                                                                                                                                                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2 Fundament   | Höhen der Leisten samt Safe Area, gemeinsame Sheet-Klasse, Viewport, Manifest, Icons, Fehlerseiten                                 | `app/globals.css`, `app/layout.tsx`, `app/manifest.ts` (neu), Icons in `public/` (neu, PNG mit Endung), `app/error.tsx` (neu), `app/not-found.tsx` (neu)                                                                                               |
| 3a Shell      | Navigationsliste, Bottom Navigation, „Mehr“, Top-Bar, Scrollposition, Dialoge als Sheet oder Vollbild. Die Schublade wird gelöscht | `features/shell/components/BottomNav.tsx` (neu), `features/shell/navigation.ts` (neu), `AppShell.tsx`, `Header.tsx`, `Sidebar.tsx`, `shared/lib/breadcrumbs.ts`, alle Dialoge aus Abschnitt 4                                                                                           |
| 3b Kernseiten | Drills, Drill-Ansicht, Pläne, Playlists, Einreichen, Profil. Danach Test am echten Handy                                           | `app/drills/`, `features/drills/components/`, `app/practice-plans/`, `features/practice-plans/components/`, `app/playlists/`, `features/playlists/components/`, `SubmitContentModal.tsx`, `CustomVideoPlayer`, `features/profile/components/`, `loading.tsx` für Playlists und Pläne (neu) |
| 3c Rest       | Startseite, Verwaltung, Resources, Fortbildungen, Toolbox-Entwurf, Übergänge                                                       | `app/page.tsx`, `app/admin/`, `features/admin/components/`, `features/resources/components/`, `app/toolbox/plans/page.tsx`, `loading.tsx` für die Verwaltung (neu)                                                                                                       |
| 4 Tablet      | Leiste links mit 80 px, zwei Spalten                                                                                               | `Sidebar.tsx`, Grids der Listen                                                                                                                                                                                                                        |
| 5 Desktop     | Container, Spalten ab 1536 px, Lesebreite                                                                                          | `app/globals.css`, Grids der Listen                                                                                                                                                                                                                    |
| 6 Abschluss   | Review, Messung nachher, Bericht, Entwürfe löschen                                                                                 | `e2e/responsive.e2e.ts`, `docs/`                                                                                                                                                                                                                       |

Innerhalb von 3a kommt die gemeinsame Navigationsliste zuerst, weil Sidebar, Tablet-Leiste und Bottom Navigation daraus lesen. Die Schublade wird erst gelöscht, wenn über die neue Navigation jede Seite erreichbar ist.

## 3. Auswahlfelder: Combobox oder nativ

Nur **„Quelle“ in `DrillPickerModal.tsx`** bekommt die `Combobox`: Dort stehen alle eigenen und bis zu 60 geteilte Playlists. Alle anderen Listen bleiben natives `<select>`:

| Auswahl                                      | Einträge                                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------- |
| Kategorie                                    | 7, im Filter plus „Alle“                                                           |
| Level                                        | 6                                                                                  |
| Team                                         | 9, mit leerer Auswahl 10. Grenzfall, bleibt nativ: feste, kurze und bekannte Liste |
| Sortierung, Resource-Art, Resource-Kategorie | je 5                                                                               |
| Rolle                                        | unter 10                                                                           |

## 4. Dialoge

Alle sieben sind natives `<dialog>` und bleiben es.

| Unter `md`                          | Dialoge                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| Vollbild                            | `DrillDialog`, `SubmitContentModal`, `DrillPickerModal`                                           |
| Bottom Sheet über gemeinsame Klasse | `FormDialog`, `DuplicatePlanButton`, `FilterPresets`, `FilterBar` (ist das Vorbild), „Mehr“ (neu) |

## 5. Risiken

| Risiko                                                                              | Vorkehrung                                                                              |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Bottom Navigation verdeckt klebende Leisten (Plan-Editor, Toolbox-Palette)          | Beide sitzen auf dem Token für die Leistenhöhe. Der Test prüft verdeckte Bedienelemente |
| Combobox-Popup liegt hinter dem modalen `<dialog>` oder unter der Tastatur          | Im Vollbild-Dialog bei 390×844 und 844×390 prüfen, am echten iPhone nach 3b             |
| Zurück schließt den Drill und soll zugleich die Listenposition erhalten             | `router.back()` bleibt. Ein Browser-Test prüft die Position                             |
| Scrollposition je Tab stellt sich her, bevor nachgeladene Inhalte da sind           | Erst nach dem Laden setzen, ohne Treffer oben beginnen                                  |
| Wegfall der Schublade trifft Wartungsmodus, Ankündigung und Login-Seiten            | Alle drei Zustände auf `test` als `coach`, `admin` und abgemeldet ansehen               |
| Vorhandene Hydration-Abweichung auf `/drills` und `/resources` (4 von 203 Aufrufen) | Ursache offen. In 3b mitmessen, nicht dem Umbau zuschreiben                             |
| Safari und echtes Handy bisher ungeprüft                                            | Halt nach 3b                                                                            |

## 6. Abweichungen von Abschnitt 4 des Auftrags

1. **Leseansicht für Pläne.** Der Auftrag verlangt einen in der Halle lesbaren Ablauf, schließt aber neue Fachfunktionen aus. Alle drei Entwürfe zeigen nur vorhandene Daten (`withTimes`, `planItemText`, `formatMinutes`), bringen aber neue Oberfläche. Das entscheidet der Nutzer mit seiner Wahl.
2. **Titel auf Detailseiten.** Die Top-Bar zeigt dort den Namen des Bereichs neben „Zurück“, zum Beispiel „Trainingspläne“. Der eigene Titel steht als Überschrift im Inhalt. So braucht die Shell keine Daten der Seite.
3. **Entwürfe im Commit.** Alle neun liegen schon jetzt in `docs/responsive/entwuerfe/`, nicht erst nach der Wahl, weil das Scratchpad ein `/clear` nicht übersteht. Nicht gewählte werden zu Beginn von Phase 2 gelöscht, die übrigen in Phase 6.

## 7. Entwürfe

Je Ansicht drei Varianten als Tafel (HTML und PNG) in [`entwuerfe/`](entwuerfe/). Jede Tafel zeigt drei Handy-Bildschirme mit 390×844, auch mit langem Titel und ohne Inhalt. Die Feldskizzen stehen für echte Videobilder. Die Vorgaben aus Abschnitt 4 des Auftrags sind in allen Varianten gleich, der Aufbau unterscheidet sich.

### App-Rahmen am Handy

| Variante | Grundidee | Blickfang | Opfert |
|---|---|---|---|
| **1a Kompakt (Empfehlung)** | Schmale Top-Bar mit Titel, Suche und Plus. „Mehr“ ist eine einfache Liste | Der Inhalt, nicht der Rahmen | Wirkt zurückhaltend |
| 1b Großer Titel | Titel in `text-3xl`, schrumpft beim Scrollen. „Mehr“ beginnt mit Name und Rolle | Seitentitel | 42 px im ersten Bildschirm, bei langem Titel 76 px. Der Übergang braucht zusätzliche Logik |
| 1c Trainingsleiste (mutig) | Am Trainingstag steht über der Navigation auf jeder Seite die heutige Einheit, ein Tipp öffnet den Plan | Uhrzeit auf Navy | 60 px Höhe auf jeder Seite, eine Abfrage mehr in der Shell. Das ist eine neue Funktion |

Empfehlung 1a: Sie lässt bei 320×640 am meisten Platz und braucht am wenigsten Code. Die heutige Einheit steht ohnehin oben auf der Startseite.

### Trainingsplan in der Halle

| Variante | Grundidee | Blickfang | Opfert |
|---|---|---|---|
| 2a Eingeklappt | Eine Seite. Eckdaten sind zu, jede Übung klappt zum Bearbeiten auf | Minutenspalte | Coaching Points erst nach einem Tipp. Beim Ablesen lässt sich versehentlich etwas ändern |
| **2b Umschalter (Empfehlung)** | „Ablauf“ zeigt alles nur zum Lesen, „Bearbeiten“ ist der heutige Editor. Längere Übungen nehmen mehr Höhe ein | Minuten in `text-3xl` neben dem Übungsnamen | Ein Tipp mehr bis zum Bearbeiten, längere Seite |
| 2c Hallentafel (mutig) | Vollbild mit einer Übung je Bildschirm, darüber die Einheit als Balken im Maßstab der Minuten | Uhrzeit in Cyan auf Navy | Den Überblick über die ganze Einheit. Weiterblättern von Hand, zusätzliche Ansicht |

Empfehlung 2b: Der Coach sieht ohne Tipp den ganzen Ablauf samt Coaching Points und kann nichts verstellen. Bestehende Pläne öffnen mit „Ablauf“, neue und leere mit „Bearbeiten“. Ungespeicherte Änderungen bleiben beim Umschalten erhalten, „Ablauf“ zeigt dann den aktuellen Stand des Editors. 2c lässt sich später auf 2b aufsetzen.

### Drill-Liste und Drill-Ansicht

| Variante | Grundidee | Blickfang | Opfert |
|---|---|---|---|
| **3a Videoliste (Empfehlung)** | Liste mit Bild links. In der Ansicht bleibt das Video oben stehen, die Reiter folgen direkt darunter | Videobild, danach Schritt 1 | Kleine Bilder. Im Querformat darf das Video nicht stehen bleiben, es scrollt dort mit |
| 3b Große Bilder | Bild in voller Breite. Ansicht ohne Reiter, alles untereinander | Videobild | Nur gut ein Drill je Bildschirm statt sechs. Fehler liegen weit unten |
| 3c Minuten (mutig) | Liste ohne Bild, nach Kategorie gruppiert, Minuten groß wie im Plan. Video erst auf Tipp | Minutenzahl | Wiedererkennen am Bild. Gruppen passen nicht zur Sortierung und zu 12 Drills je Seite |

Empfehlung 3a: Sechs Drills je Bildschirm, und der Ablauf ist ohne Scrollen sichtbar. Die vorhandenen Reiter und die Listenansicht bleiben in der Struktur erhalten. Autor, Ziel, Einschränkungen und Tags wandern unter den Ablauf. Der Umschalter Raster/Liste entfällt unter `md`, dort gibt es nur die Liste. Auf der Drill-Seite entfällt das Suchsymbol der Top-Bar, weil das Suchfeld direkt darunter steht.

### Austauschtest

Maßstab ist „Gegen generisches Aussehen“ in `docs/DESIGN.md`: Passt die Ansicht mit anderem Logo zu jeder anderen Software?

- **1a:** Der Rahmen allein besteht nicht, eine Top-Bar mit fünf Tabs gibt es überall. Das ist gewollt, den Bezug zum Training liefert der Inhalt. Auf der Startseite sind das Einheiten mit Uhrzeit, Minuten und Übungen.
- **1b:** Wie 1a, der große Titel ändert daran nichts.
- **1c:** Besteht, die heutige Einheit ist Teil des Rahmens.
- **2a:** Besteht knapp. Minuten und Uhrzeiten tragen die Liste, aufgeklappt wirkt sie wie ein gewöhnliches Formular.
- **2b:** Besteht. Minuten, Aufbau und Coaching Points bestimmen den Aufbau, die Höhe folgt der Dauer.
- **2c:** Besteht am deutlichsten durch Zeitbalken, Uhrzeit und „Danach“.
- **3a und 3b:** Bestehen nur mit echten Videobildern. Fehlen sie, bleibt in 3a eine gewöhnliche Liste. Der Platzhalter ohne Bild braucht in der Umsetzung deshalb Sorgfalt.
- **3c:** Besteht ohne Bilder, weil die Minuten führen.

## 8. Übrige Ansichten

Abgeleitet aus den Empfehlungen: weiße Listen mit Linien auf Ice, wichtigste Zahl links, Aktionen mit mindestens 44 px. Bei anderer Wahl werden die Listen angepasst.

- **Startseite:** Nur Layout. Die nächsten Einheiten stehen oben, Uhrzeit links. Die Bereiche mit Beispieldaten folgen darunter und behalten ihren Inhalt.
- **Planübersicht:** Die Woche wird mobil zur Liste der sieben Tage, Tage ohne Training bleiben niedrig. Das Plus je Tag wächst auf 44 px. Im Monat führt der ganze Tag wie bisher zur Woche.
- **Plan bearbeiten:** Eckdaten eingeklappt, sobald der Plan Übungen hat. Verschieben über Griff und zusätzlich Knöpfe im Aktionsmenü. Die Speicherleiste sitzt über der Bottom Navigation.
- **Drills hinzufügen:** Vollbild mit Suche oben und den Zeilen aus 3a. Anzahl und Schließen bleiben stehen. „Quelle“ ist die einzige Combobox.
- **Filter:** Das vorhandene Sheet bleibt. Kategorien und Schnellfilter wachsen auf 44 px, „Treffer anzeigen“ steht unten fest.
- **Playlists und Playlist-Detail:** Übersicht als Liste mit Titel, Anzahl und Sichtbarkeit. Im Detail Zeilen wie in 3a mit Griff rechts, weitere Aktionen im Sheet.
- **Einreichen:** Vollbild, die Felder einspaltig. Der Absende-Knopf steht unten fest, die Warnung bei ungespeicherten Änderungen bleibt.
- **Profil:** Einspaltig, Bild und Name oben. Eigene Drills als Liste mit Status, Aktionen im Sheet.
- **Resources und Fortbildungen:** Liste mit Titel, Art und Quelle. „Als gesehen markieren“ ist bei Fortbildungen ein Knopf in voller Breite im Detail.
- **Verwaltung, Dashboard und Review:** Kennzahlen als Zeilen statt Karten. Im Review steht das Video oben, die Angaben folgen, die Entscheidung bleibt unten fest.
- **Verwaltung, Inhalte und Coaches:** Unter `md` Liste mit Auswahlkästchen links und Aktionsmenü rechts. Bei einer Auswahl erscheint die Sammelaktion über der Bottom Navigation.
- **Auswertung und Einstellungen:** Nur bedienbar: einspaltig, kein Überlauf, Touch-Ziele mit 44 px.
- **Toolbox-Entwurf (`/toolbox/plans`):** Nur Grundregeln. Die Palette klebt unter `lg` nicht mehr und verdeckt den Plan nicht.
- **Fehler, nicht gefunden, Wartung, Anmeldung:** Eine Überschrift, ein Satz, eine Aktion. Anmeldung und Wartung ohne Navigation wie bisher.
- **Tablet:** Leiste links mit 80 px. Drills und Playlists zweispaltig, der Plan „Ablauf“ einspaltig mit größerem Abstand.
- **Desktop:** Sidebar und Kopfzeile bleiben. Höchstens zwei schmalere Breiten: `max-w-5xl` für Plan und Playlist, `max-w-4xl` für Resource-Details. Mehr Spalten ab 1536 px.

## 9. Fragen zum „Go“

**Antwort des Nutzers (15.12.2026): „Go mit 1a, 2b, 3a“.** Damit ist die Leseansicht nach 2b beschlossen. Am selben Tag hat er auch `axe-core` und `slate` für Nebentexte am Desktop zugestimmt, beides ist umgesetzt. Offen ist nur die Desktop-Sidebar, dort gilt die Spalte „Ohne Ja“: nur die gemeinsame Liste. Die Vorschläge darunter gelten. Die nicht gewählten Entwürfe sind gelöscht, sie stehen in Commit 7d94c1a.

**Brauchen ein ausdrückliches Ja**, sonst gilt der Wert rechts:

| Frage | Ohne Ja |
|---|---|
| Nebentexte in `muted` auch am Desktop auf `slate` umstellen (Kontrast 3,4 statt nötiger 4,5)? | Nur mobil |
| Desktop-Sidebar beim Umbau an `DESIGN.md` angleichen (kein Verlauf, keine Großbuchstaben, keine Schrift unter 12 px)? | Nur die gemeinsame Navigationsliste |
| Leseansicht für Pläne bauen (2b oder 2c)? Ablauf B in `docs/PRODUCT.md` wird dann angepasst, dort öffnet ein Plan bisher immer im Editor | Aufbau nach 2a: nur der Editor wird lesbarer |
| `axe-core` als Entwicklungs-Abhängigkeit aufnehmen? | Messung wie bisher über die Kopie aus `eslint-config-next`. Fällt sie dort weg, entfällt die Messung ohne Meldung |

**Vorschlag gilt, wenn nichts anderes gesagt wird:**

- Startseite nur im Layout, Beispieldaten bleiben.
- Datumsfelder bleiben am Handy nativ.
- App-Icon: Pokal auf Navy, bis ein Logo vorliegt.
- Test am echten Handy über eine HTTPS-Testadresse mit eigener Datenbank und Clerk-Testinstanz.
- Die Verbote aus `DESIGN.md` gelten in umgebauten Ansichten auch am Desktop.
- Kein Druckknopf im Plan-Editor. Er wäre eine neue Fachfunktion und käme nach dem Epic.
- Resources und Fortbildungen werden voll mobil, in Phase 3c.
- `/toolbox/plans` bekommt nur die Grundregeln: kein Überlauf, bedienbar.
- Verwaltung am Handy: Review und Dashboard voll, Inhalte und Coaches als Liste, Auswertung und Einstellungen nur bedienbar.
- Die Abläufe A und C in `docs/PRODUCT.md` gelten als bestätigt, Ablauf B nach der Antwort zur Leseansicht.
- In einen Plan kommt ein Drill weiterhin nur über den Plan-Editor (Ablauf C). Ein Knopf „Zu Plan“ in der Drill-Ansicht wäre eine neue Funktion.

## 10. Was nicht geprüft ist

Die Entwürfe sind Standbilder für das Hochformat mit 390×844. Querformat, 320 px, Tastatur, Safari und echte Videobilder werden erst in der Umsetzung geprüft.
