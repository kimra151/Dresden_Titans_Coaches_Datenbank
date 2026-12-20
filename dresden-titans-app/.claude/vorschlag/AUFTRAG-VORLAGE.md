# Vorlage: Auftrag an den Agenten

Ein vollständiger Auftrag in **einer** Nachricht spart Tokens und Fehlversuche. Diese Datei wird nicht automatisch geladen; sie ist zum Kopieren gedacht.

```
Ziel: <was soll danach anders sein, ein Satz>
Ort: <Feature/Datei, z. B. src/features/orders>
Regeln: <fachliche Details: Werte, Formate, Grenzfälle>
Fertig, wenn: <prüfbare Kriterien, z. B. Beispiel-Ein-/Ausgaben>
Nicht anfassen: <was unverändert bleiben muss>
```

Beispiel:
```
Ziel: Rechnungen für reine Buchbestellungen mit 7 % statt 19 % besteuern.
Ort: src/features/billing
Regeln: "rein" = ALLE Positionen haben eine SKU mit Präfix "BOOK-". Sonst 19 %.
Fertig, wenn: 100 € + 50 € Bücher -> Steuer 10,50 €; 100 € Buch + 50 € Stift -> 28,50 €; alle Tests grün.
Nicht anfassen: Rechnungsnummern, Statusregeln.
```

## Regeln für Nachrichten

1. **Alles Wichtige in die erste Nachricht.** Nicht häppchenweise nachliefern.
2. **Läuft es in die falsche Richtung: früh abbrechen** (Esc) und mit `/rewind` zurückgehen oder neu starten, statt lange nachzukorrigieren.
3. **Eine Aufgabe pro Sitzung.** Für Neues `/clear` (kostet nichts); `/compact` nur, wenn der bisherige Verlauf wirklich gebraucht wird (das Zusammenfassen ist selbst eine große Anfrage).
4. **Auf Dateien verweisen statt einzufügen.** `@src/features/orders/contract.ts` statt den Inhalt in die Nachricht zu kopieren. Logs nicht einfügen, sondern den Befehl nennen, der sie erzeugt.
5. **Prüfbare Kriterien mitgeben** (Beispielwerte, Testname). Der Agent prüft sich dann selbst.
6. **Größere Aufgaben erst planen lassen** (Plan-Modus, Shift+Tab) und den Plan bestätigen.
