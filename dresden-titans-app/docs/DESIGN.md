# Design-System

Quelle der Werte ist `app/globals.css` (`@theme`, Tailwind v4). Hier steht nur, wie sie zu benutzen sind. Farben nie als Hex-Wert in Komponenten schreiben, sondern als Klasse (`bg-navy`, `shadow-navy/10`) oder `var(--color-navy)`.

Ausnahmen mit festen Werten, bei einer neuen Farbe mitändern: `shared/lib/pdf.ts`, `features/practice-plans/components/PlanPdf.tsx`, `features/admin/components/AnalyticsPdf.tsx` (PDF kennt kein CSS), `features/auth/components/titansAppearance.ts` (Login), `features/admin/components/ViewsChart.tsx` (Diagramm) sowie `app/manifest.ts` und `viewport` in `app/layout.tsx` (Farben der installierten App). Ändert sich `navy`, auch `public/icon-*.png` und `app/favicon.ico` neu erzeugen: Pokal von lucide in Weiß auf Navy.

## Farben

Kontrast nach WCAG, gemessen auf Weiß und auf dem Seitenhintergrund Ice. Normaler Text braucht 4,5, große Schrift und Symbole brauchen 3.

| Token | Wert | Auf Weiß | Auf Ice | Wofür |
|---|---|---|---|---|
| `navy` | `#122657` | 14,58 | 12,97 | Überschriften, Text, dunkle Flächen und Knöpfe |
| `primary` | `#3075a5` | 4,98 | 4,43 | Hauptknöpfe, Links, Fokusring. Kleiner Text nur auf Weiß |
| `cyan` | `#4ec6f4` | 1,96 | 1,75 | Akzent, Markierung. Als Text nur auf Navy (7,43) |
| `ice` | `#e6f4fa` | – | – | Seitenhintergrund, Hover |
| `slate` | `#3d5179` | 7,92 | 7,05 | Fließtext, Nebentext |
| `muted` | `#838ba1` | 3,40 | 3,03 | Nur Symbole. Für Text und Platzhalter zu schwach, dort `slate` |
| `neutral` | `#d2d1d2` | 1,52 | 1,35 | Linien und Rahmen, nie Text |

`cat-orange` und `cat-orange-light` gehören nur zum Hinweis „noch leer“ auf der Startseite. Farben für Level und Status kommen aus der Tailwind-Palette.

## Schrift
- `font-montserrat` für Seitentitel und große Überschriften, Inter (Vorgabe) für alles andere. Beide lädt `app/layout.tsx`.
- Eingabefelder am Handy mindestens 16 px (`text-base md:text-sm`), sonst zoomt iOS hinein.

## Abstand, Radius, Schatten
Alles Tailwind-Standard, keine eigenen Werte.
- Abstand: Raster von 4 px (`p-1` = 4 px).
- Radius: `rounded-lg` 8 px für Kleines, `rounded-xl` 12 px für Knöpfe und Felder, `rounded-2xl` 16 px für Karten, `rounded-3xl` 24 px für große Flächen.
- Schatten: `shadow-sm` ruhend, `shadow-md` bei Hover, `shadow-lg` und mehr für Schwebendes und einzelne hervorgehobene Flächen. Farbig über Token, etwa `shadow-lg shadow-navy/10`.

## Seitenaufbau
- `AppShell` setzt Ice-Hintergrund und Außenrand. Seiten setzen keinen eigenen Rand.
- `page-container` (in `app/globals.css`): höchstens 1400 px breit (ab 1536 px 1800 px), zentriert. Drills, Playlists, Resources und Pläne haben dann vier statt drei Spalten. Für Listen und Übersichten. Formulare bleiben schmaler.
- Ebenen: Kopfzeile, Bottom Navigation und Tablet-Leiste `z-30`, Menü am Desktop und Popups aus `components/ui/` `z-50`, Sprunglink `z-[60]`. Dialoge als natives `<dialog>` liegen immer darüber.
- Höhe der Leisten: `topbar` (56 px, ab `md` 72 px) und `bottomnav` (58 px, am Handy quer 44 px, ab `md` 0), beide samt Safe Area, als `h-topbar`, `top-topbar`, `pb-bottomnav` und so weiter. Was oben klebt, nimmt `top-topbar`. Was unten klebt oder fixiert ist, rechnet `var(--spacing-bottomnav)` zu seinem Abstand dazu. Feste Pixelwerte liegen sonst unter einer Leiste.
- Kein `scroll-padding-top` auf `html`: Die Seite rutscht sonst beim Tippen in der Kopfzeile, und Next springt beim Öffnen eines Dialogs nach oben. Ziele in `main` haben stattdessen `scroll-margin-top` (`app/globals.css`).
- Safe Area: Die Seite reicht bis an den Bildschirmrand (`viewport-fit=cover`). Links und rechts gleicht `body` aus. Was fest am Rand klebt, rechnet `env(safe-area-inset-*)` selbst ein.
- Kleine Dialoge: Klasse `sheet` auf dem `<dialog>`. Unter 768 px Blatt von unten, darüber zentriert, Breite mit `md:max-w-*`. Der Inhalt braucht unten `pb-[max(1.25rem,env(safe-area-inset-bottom))]`. Vorbild: `features/drills/components/FilterBar.tsx`.
- Große Dialoge: Klasse `dialog-full`. Unter 768 px ganzer Bildschirm, darüber zentriert mit `md:`-Klassen für Breite und Höhe. Kopf und Fuß setzen die Safe Area selbst. Vorbild: `features/drills/components/DrillDialog.tsx`.
- Fehlerseiten (`app/error.tsx`, `app/not-found.tsx`): eine Überschrift, ein Satz, eine Aktion, keine technische Meldung.
- Navigation: unter 768 px Top-Bar und Bottom Navigation, der Rest steht unter „Mehr“. Ab 768 px (`md`) Leiste links mit 80 px und Kurznamen, ab 1024 px (`lg`) das ganze Menü, einklappbar und bei Touch anfangs eingeklappt. Alle lesen `features/shell/navigation.ts`, neue Bereiche nur dort eintragen.

## Bedienbarkeit
- Fokusring: `outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40`.
- Bedienelemente, die man am Handy tippt, mindestens 44 × 44 px (`min-h-11`, `size-11`).
- Knöpfe nur mit Symbol brauchen ein `aria-label`.
- Was unsichtbar ist, darf keinen Fokus bekommen (`invisible`, `hidden` oder `inert`, nicht nur `opacity-0` oder verschoben).
- Bewegung mit `motion-reduce:` abschalten.

## Bausteine aus shadcn/ui
Liegen als eigener Code in `components/ui/`, sind an die Regeln oben angepasst und dürfen geändert werden.
- `DatePicker`: Datum mit deutschem Kalender. Mit `name` schickt er wie `<input type="date">` JJJJ-MM-TT im Formular mit.
- `Combobox`: Auswahl mit Suche, ab etwa zehn Einträgen. Für kurze Listen bleibt das native `<select>`.
- `Popover`, `Calendar`, `Button`, `Input`, `InputGroup`, `Textarea`: Unterbau der beiden. In Ansichten, die schon eigene Knöpfe und Felder haben, nicht mischen.
- Popups funktionieren auch in `<dialog>`, darum kümmert sich `use-dialog-container.ts`.
- Weitere holen: `pnpm dlx shadcn@4.24.1 add NAME`, nie mit `--overwrite`. Danach in der neuen Datei `bg-muted` durch `bg-ice` ersetzen (unser `muted` ist ein Grau für Symbole), `dark:` entfernen, Höhen auf 44 px, Radius auf `rounded-xl`, Texte auf Deutsch und Popups wie in `popover.tsx` an `useDialogContainer` hängen.
- Die zusätzlichen Farbnamen (`accent`, `ring`, `muted-foreground` und weitere) sind nur für diesen Ordner. Überall sonst die Namen aus der Tabelle oben.

## Gegen generisches Aussehen
Gilt für neue und überarbeitete Ansichten. Bestehende Seiten verstoßen noch dagegen und sind darin kein Vorbild.
- **Austauschtest:** Passt die Ansicht mit anderem Logo genauso zu jeder anderen Software, ist sie nicht fertig. Die Gestaltung kommt aus dem Training: Ablauf, Minuten, Gruppen, Feld, Videobild.
- Jede Ansicht hat einen klaren Blickfang und eine Hauptaktion. Der Rest tritt sichtbar zurück.
- Karten nur für eigenständige, anklickbare Dinge. Sonst Liste, Tabelle, Linie oder Abstand. Nie Karten in Karten, nie ein Raster gleicher Karten als Seitenaufbau.
- Schriftgrößen nur `text-xs`, `text-sm`, `text-base`, `text-xl`, `text-3xl`. Keine festen Werte wie `text-[13px]`, nichts unter 12 px.
- Fett nur für Titel und den wichtigsten Wert. Fließtext und Nebentext normal, Knöpfe `font-semibold`.
- Keine kleinen gesperrten Überschriften in Großbuchstaben, auch nicht mit Symbol davor.
- Keine Verläufe, kein Glaseffekt als Schmuck, kein Anheben oder Vergrößern bei Hover.
- Symbole nur, wenn sie etwas erklären. Keine Stockfotos, nur echte Videobilder oder nichts.
- Zahlen in Spalten mit `tabular-nums`.
- Texte konkret: „Drei Übungen fehlen noch“ statt „Bereit für die nächste Einheit?“.
