---
name: design
description: Fester Ablauf für alles Sichtbare im Coaches Vault, vom Entwurf bis zur Prüfung, mit impeccable und web-design-guidelines. Nutzen, sobald eine Seite oder Komponente neu gestaltet, überarbeitet, verschönert oder auf UI/UX geprüft werden soll, auch bei „mach das schöner“, „moderner“ oder „sieht nach KI aus“.
argument-hint: "[Seite oder Komponente] [Wunsch]"
---

# Design-Ablauf

Auftrag: $ARGUMENTS

## Rangfolge bei Widerspruch
1. Wunsch des Nutzers
2. `docs/DESIGN.md` und `docs/PRODUCT.md`
3. Skill `impeccable:impeccable`
4. Skill `web-design-guidelines`

Für impeccable gilt: Modus **Operate**. Farben, Schriften und Tokens des Vereins sind gesetzt, auch Inter. Aufbau, Gewichtung und Dichte dürfen sich stark ändern. `docs/DESIGN.md` nie ersetzen, keine `DESIGN.md` oder `PRODUCT.md` im Hauptordner anlegen (sie würden die in `docs/` verdecken). Das Plugin prüft hier nicht automatisch, Schritt 5 ist deshalb Pflicht.

Ponytail gilt für den Code, nicht für den Entwurf: wenig Code und keine neuen Pakete, aber keine Abstriche bei Aufbau, Zuständen und Feinschliff.

## Kleine Änderung
Ein Abstand, eine Farbe, ein Text: direkt nach `docs/DESIGN.md` ändern, im Browser ansehen, fertig. Der Rest gilt für ganze Ansichten.

## 1. Verstehen
- `docs/KARTEN.md` zur Karte, Code der Ansicht und die Ansicht selbst im Browser ansehen (375 und 1440 px).
- In je einem Satz festhalten: Wer nutzt sie wo? Was muss in drei Sekunden klar sein? Was ist die eine Hauptaktion?
- Hat der Nutzer keine Vorbilder genannt, einmal danach fragen: zwei bis drei Apps oder Screenshots und was daran gut ist. Ohne Antwort weiterarbeiten.

## 2. Entwerfen
- `impeccable:impeccable` mit `shape` nutzen.
- Drei Varianten, die sich im **Aufbau** unterscheiden, nicht in Farbe oder Radius. Zu jeder: Grundidee, Blickfang, was sie opfert. Eine davon darf mutig sein.
- Als einfache HTML-Dateien im Scratchpad, mit den Werten aus `app/globals.css` und glaubwürdigen Inhalten: langer Titel, leere Liste, viele Einträge.
- Jede Variante gegen „Gegen generisches Aussehen“ in `docs/DESIGN.md` halten. Wer den Austauschtest nicht besteht, wird neu entworfen, nicht verschönert.
- Dem Nutzer Screenshots und eine klare Empfehlung zeigen. **Hier anhalten, bis er gewählt hat.** Noch kein App-Code.

## 3. Bauen
- Vorhandene Komponenten und natives `<dialog>` wiederverwenden. Datumswähler und Auswahl mit Suche gibt es in `components/ui/` (shadcn/ui, Regeln in `docs/DESIGN.md`). Logik, Rechte und Server Actions nicht anfassen.
- Alle Zustände bauen: laden, leer, Fehler, lang, Fokus, gesperrt.

## 4. Ansehen und kritisieren
- Screenshots bei 375, 768 und 1440 px, in der Testumgebung, nie mit der echten Datenbank.
- `impeccable:impeccable` mit `critique`, dann die fünf größten Schwächen nennen und beheben. Danach noch eine Runde, nicht mehr.

## 5. Prüfen
- Eigene Verbote in den geänderten Dateien suchen. Jeder Treffer wird behoben oder begründet:
  ```bash
  grep -nE 'text-\[[0-9.]+(px|rem)\]|uppercase|tracking-wide|shadow-(xl|2xl)|(bg-gradient|bg-linear)-|hover:(-translate|scale)|unsplash' DATEI.tsx
  ```
- Den Detektor über dieselben Dateien laufen lassen. Den Befehl gibt impeccable beim Laden unter `MANUAL_DETECTOR_REQUIRED` aus. Er findet nur einen Teil, keine Meldung heißt nicht gut.
- `impeccable:impeccable` mit `audit` und `web-design-guidelines` auf die geänderten Dateien.
- Meldungen am Code nachprüfen. Ausnahmen für den Detektor nur eintragen, wenn der Nutzer zustimmt.

## Abschluss
Vorher und nachher zeigen, offene Schwächen ehrlich nennen. Neue Regeln, die für mehrere Seiten gelten, in `docs/DESIGN.md` eintragen.
