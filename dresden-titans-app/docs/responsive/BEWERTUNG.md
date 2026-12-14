# Bewertung des ursprünglichen Prompts zu Epic 7

Stand 14.12.2026. Die angepasste Fassung steht in `PROMPT.md`.

**Urteil:** Das Ziel ist sinnvoll und mit dem vorhandenen Stack umsetzbar. Der Prompt war aber für eine öffentliche Webseite geschrieben, enthielt Widersprüche und verlangte Nachweise, die hier nicht möglich sind. „Von einer nativen App nicht zu unterscheiden“ ist als Richtung gut, als Abnahmekriterium nicht prüfbar. Ersetzt durch drei Abläufe, die am Handy mit einer Hand gehen müssen.

| Abschnitt | Urteil | Begründung |
|---|---|---|
| 1 Zielgruppe | angepasst | Der Vault ist intern und nur mit Login erreichbar. Nutzer sind Coaches und Admins, keine Interessierten. |
| 1 Vorbilder | stark gekürzt | Hero, Store-Badges, Newsletter, Social Proof und Footer haben in einer internen App keinen Platz. Die Muster für Navigation und Karten bleiben. Die Seiten wurden für diese Bewertung nicht geöffnet. |
| 2 Phasen, Stopp nach dem Plan | übernommen | Guter Schutz vor Arbeit in die falsche Richtung. Ergänzt um einen zweiten Stopp für den Test am echten Handy. |
| 2 Alles in einem Durchgang | angepasst | Zu groß für eine Sitzung. Jede Phase wird eine eigene Sitzung mit Commit. |
| 3.1 Bottom Navigation, Bottom Sheets, Safe Areas | übernommen | Größter Nutzen. Das Filter-Sheet in `FilterBar` ist schon das passende Muster. |
| 3.1 Nur der Inhaltsbereich scrollt | geändert | Ein innerer Scrollbereich bricht die Scroll-Wiederherstellung, die sticky Filterleiste und den Tipp auf die iOS-Statusleiste. Sieht gleich aus, wenn das Fenster scrollt. |
| 3.1 PWA | übernommen | Wenig Aufwand. Icons brauchen eine Dateiendung, sonst sperrt sie `proxy.ts`. Ein Service Worker ist für die Installation nicht nötig. |
| 3.1 Seitenübergänge | optional | In Next 16 experimentell, und der bekannte Hänger beim Neuladen ist ungeklärt. Kommt zuletzt und ist abschaltbar. |
| 3.1 Touch-Ziele, Formulare, Feedback, Fokus | übernommen | Hier liegt das gemessene Hauptproblem. Auf `/drills` sind 18 von 21 Elementen kleiner als 44 px. |
| 3.1 Skeletons, Leer- und Fehlerzustände | übernommen | Fehlen außerhalb der Drills fast überall. |
| 3.1 Sheet ziehen, Top-Bar ausblenden, große Titel beim Scrollen | gestrichen | Viel Aufwand und Fehlerquellen, kein Gewinn für die wichtigen Abläufe. |
| 3.1 Segmented Controls, Action Sheets | angepasst | Nur für vorhandene Umschalter und Menüs. Auswahlfelder bleiben nativ, das Handy zeigt dafür schon die eigene Auswahl. |
| 3.1 `srcset`, `sizes` | zurückgestellt | Vorschaubilder kommen unverkleinert aus R2. Lazy Loading und feste Verhältnisse kommen, kleinere Bildgrößen brauchen eine eigene Karte. |
| 3.2 Tablet | angepasst | 1024 × 768 war zugleich Tablet und Desktop. Jetzt gilt dort das Desktop-Layout mit eingeklappter Sidebar. |
| 3.3 Desktop fluide | angepasst | Kleiner als gedacht: kein Überlaufen bei 1024, 1440 und 2560 px. Es bleiben Container, Spalten und Lesebreite. |
| 4 Breakpoints und Tokens | gekürzt | Die Breakpoints sind schon einheitlich. Aufzuräumen sind Schriftgrößen, Containerbreiten und einzelne Hex-Farben. |
| 5 Leitplanken | übernommen | Passen. Widerspruch: Das Grau für Texte verfehlt WCAG AA, soll aber unverändert bleiben. Das entscheidet der Nutzer. |
| 6 Prüfungen | gekürzt | 13 Größen, 50-px-Schritte und alle Bilder im Repository kosten mehr, als sie zeigen. Jetzt 7 Größen, 100-px-Schritte, höchstens 12 Bilder in Git. |
| 6 Lighthouse-PWA-Prüfung | gestrichen | Gibt es in aktuellem Lighthouse nicht mehr. |
| 6 iPhone-Profil in Playwright | eingeschränkt | Es läuft in Chrome und ist kein Safari. Simulator und WebKit sind hier nicht installiert. |
| 7 Bericht | gekürzt | Höchstens zwei Seiten, Entscheidungen als ADR wie im Projekt üblich. |
| Im Original nicht enthalten | ergänzt | Entwurfsseiten mit erfundenen Daten, tote Links, Videoplayer am iPhone, Wartungsmodus, Rollen, PDF-Download in der installierten App. |

## Größte Risiken
1. **Die Startseite ist ein Entwurf.** In der App wäre sie der erste Bildschirm, mit erfundenen Terminen. Echte Daten sollten vorher kommen.
2. **Kein Weg zum echten Handy.** Die Testumgebung ist nur auf diesem Rechner erreichbar. Ohne HTTPS-Testadresse bleibt das iPhone ungeprüft.
3. **Schlechtes Netz in der Halle** löst dieses Epic nicht. Den Plan des Tages offline zu lesen wäre eine eigene, lohnende Karte.
