# 0008 – Design mit impeccable und eigenem Ablauf
Status: angenommen
Datum: 2026-12-15
## Kontext
Die Oberfläche wirkt stellenweise generisch: 141 feste Schriftgrößen, 261-mal `font-bold`, 69 große Radien in `app` und `components`. Das Design-System nannte Werte, aber keine Verbote und keinen Ablauf.
## Entscheidung
- `impeccable` 4.0.4 aus `claude-community`, auf Commit gepinnt, nur für dieses Projekt eingeschaltet. Diese Fassung besteht aus lesbarem JavaScript. Die neuere 4.13 aus dem Autoren-Repo startet stattdessen ein Programm, das sie bei Bedarf herunterlädt, und wurde deshalb nicht genommen.
- Vercels `web-design-guidelines` (MIT) als Kopie in `.claude/skills/`, mit Abweichungen für deutsche Texte.
- Eigener Skill `design` legt Reihenfolge und Vorrang fest, `docs/DESIGN.md` nennt die Verbote.
- shadcn/ui (Stil `base-nova` auf Base UI, MIT) für einzelne Bausteine, die der Browser nicht gut kann: Auswahl mit Suche und Datumswähler. Auf Wunsch des Nutzers noch am 15.12.2026 ergänzt. Der Code liegt in `components/ui/` und gehört uns. Andere Bibliotheken kommen nicht dazu, vorhandene Dialoge und Filter bleiben.
## Folgen
- Die Fassung aus dem Marketplace bringt nur den Skill mit, keine Hooks. Geprüft wird in Schritt 5 des Skills `design`. Der Detektor fand am 15.12.2026 in `app` und `components` nur eine Stelle, weil er wenige auffällige Muster kennt, deshalb steht dort zusätzlich eine Suche nach den eigenen Verboten.
- Versionsabfrage und Auswahl-Statistik an impeccable.style sind per `env` abgeschaltet. Beim Entwerfen neuer Stilwelten kann `concept-seed.mjs` trotzdem Vorschläge von dort laden, gesendet werden nur allgemeine Angaben wie der Modus. `generate-image.mjs` ruft OpenAI auf und braucht einen eigenen Schlüssel.
- shadcn bringt fünf Pakete mit: `@base-ui/react`, `react-day-picker`, `date-fns`, `class-variance-authority`, `cn`. Der kopierte Code weicht von der Vorlage ab (Farben, Größen, deutsche Texte, Popups in `<dialog>`, ein fehlendes `ref` im Kalender). Ein erneutes `add --overwrite` würde das löschen.
- Bestehende native Felder wurden nicht ersetzt.
## Wann neu bewerten
Nach drei überarbeiteten Ansichten. Nutzt bis dahin keine Ansicht `components/ui/`, Ordner und Pakete wieder entfernen.
## Nachtrag 2026-12-17 (Ende Epic 7)
`components/ui/` wird nur von `features/practice-plans/components/DrillPickerModal.tsx` benutzt (Button, Input, Textarea, Popover, Combobox-Teile). `calendar`, `date-picker`, `input-group` und `combobox` sind in keiner Ansicht eingebunden. Vorschlag, vom Nutzer zu entscheiden: ungenutzte Dateien samt `react-day-picker` und `date-fns` entfernen, falls kein Datumswähler geplant ist. Bis zur Entscheidung bleibt alles stehen.
