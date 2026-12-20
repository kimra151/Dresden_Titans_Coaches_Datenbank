# Bekannte Probleme

Vor jeder Fehlersuche hier nachsehen. Behobenes löschen, Neues ergänzen.

Format: `- [Datum] Symptom — Ursache: Grund, Datei — Prüfen: Befehl/Test`. „[unbekannt]“ = Datum nicht überliefert. „[abgedeckt durch …]“ = ein Test fängt es ab, der Eintrag bleibt als Begründung.

## Daten und Uploads

- [unbekannt] Datei bleibt nach Löschen oder Ersetzen eines Resource- oder Fortbildungs-Eintrags mit PDF in R2 liegen (wie bei Videos) — Ursache: Löschen entfernt nur die Datenbankzeile, nicht das R2-Objekt, `features/resources/actions/resources.ts` — Prüfen: R2-Bucket nach verwaisten Schlüsseln durchsehen.
- [unbekannt] Scheitert das Speichern nach dem Upload und schließt der Admin das Fenster, bleibt die Datei ungenutzt in R2 — Ursache: Upload und Speichern sind getrennte Schritte ohne Aufräumen, `features/resources/actions/resources.ts` — Prüfen: wie oben.
- [unbekannt] Scheitert das Speichern eines Drills, bleiben Video und Bild ungenutzt in R2 — Ursache: Upload vor dem Speichern, kein Aufräumen, `features/drills/actions/uploadFileToR2.ts` — Prüfen: R2-Bucket nach verwaisten Schlüsseln durchsehen.
- [unbekannt] Upload-Limit (5 pro Minute) greift je Server-Prozess, nicht gesamt — Ursache: Zähler liegt im Speicher des Prozesses, `features/drills/actions/uploadFileToR2.ts` — Prüfen: Datei lesen, bei mehreren Instanzen gemeinsamen Speicher nötig.
- [unbekannt] Liste zeigt je Seite höchstens 200 Resource-Einträge, ohne Seitenwechsel — Ursache: Konstante `MAX_RESOURCES`, `features/resources/resources.ts` — Prüfen: `grep -n MAX_RESOURCES features/resources/resources.ts`.
- [unbekannt] Wechselt ein Eintrag von `CLINIC` zu einer anderen Art, bleiben die Gesehen-Markierungen unsichtbar in der Tabelle — Ursache: Markierungen werden nicht mit umgezogen oder gelöscht, `features/resources/actions/resources.ts` — Prüfen: Art eines Eintrags mit Markierungen ändern, Tabelle `Gesehen` ansehen.
- [unbekannt] Vorschaubilder werden unverkleinert geladen — Ursache: `unoptimized` an den Bildern, `features/drills/components/DrillCardParts.tsx` — Prüfen: `grep -rn unoptimized features app shared`.

## Sichtbarkeit und Nutzer

- [unbekannt] Bisherige Playlists mit „Öffentlich“ oder „Team“ sind jetzt wirklich für andere sichtbar; geteilte Playlists zeigen nur die 60 neuesten — Ursache: Sichtbarkeit wird seit diesem Stand ausgewertet, Limit in `features/playlists/actions/playlists.ts` — Prüfen: `grep -n "60" features/playlists/actions/playlists.ts`, Prüfliste in `docs/KARTEN.md`.
- [unbekannt] `User.team` ist bei bestehenden Usern leer, bis Profil oder Team gespeichert wird — Ursache: Feld neu, keine Datenmigration, `prisma/models/auth.prisma` — Prüfen: `/profile` öffnen, Team speichern.
- [unbekannt] Löschen eines Users in Clerk löscht per Webhook auch seine Drills, Playlists und Pläne — Ursache: Kaskade bei `user.deleted`, `app/api/webhooks/clerk/route.ts` — Prüfen: Webhook-Route lesen, vor dem Löschen Export bedenken.

## Fehlerbehandlung

- [unbekannt] Ohne erreichbare Datenbank antwortet `/admin` mit 500 — Ursache: `app/admin/layout.tsx` fragt die Datenbank ohne Abfangen, es gibt keine `app/error.tsx` — Prüfen: Datenbank stoppen, `/admin` öffnen.
- [unbekannt] Scheitert der Mailversand, steht das nur im Server-Log, einen zweiten Versuch gibt es nicht — Ursache: Fehler wird geloggt und verschluckt, kein Retry, siehe `docs/EMAIL.md` — Prüfen: Server-Log nach Mailfehlern durchsuchen.

## Oberfläche und Routen

- [unbekannt] Beschreibung, Tags und Entwürfe haben noch keine Oberfläche — Ursache: nur im Datenmodell, `prisma/models/drills.prisma` — Prüfen: `pnpm map drills`.
- [unbekannt] Auf der Startseite sind „Weiterlernen“, „Meine Playlisten“ und „Neue Übungen“ Beispieldaten ohne Ziel, „Jetzt starten“ tut nichts; Begrüßung und Trainingspläne sind echt — Ursache: Platzhalter, `app/page.tsx` — Prüfen: Startseite öffnen.
- [unbekannt] Menüpunkte `/movement` und `/workouts` fehlen — Ursache: aus `features/shell/components/Sidebar.tsx` entfernt, bis es die Seiten gibt; ihr Vorladen endete im Produktions-Build nie, ein Browser-Test (`networkidle`) scheiterte nur auf `test-prod` — Prüfen: `pnpm exec playwright test` gegen `test-prod`. Seitdem laufen alle Browser-Tests auch im Produktions-Build.
- [unbekannt] Abgefangene Route liefert den Parameter mit Routenmarker (`(.)(.)d1` statt `d1`) — Ursache: Next 16.5.1 in `app/drills/@modal/(.)[id]/page.tsx`, die Seite entfernt den Marker; weitere abgefangene Routen brauchen dasselbe — Prüfen: [abgedeckt durch `e2e/navigation.e2e.ts`]. Nach einem Next-Update prüfen, ob das wegfallen kann.

## Betrieb und Werkzeuge

- [unbekannt] Der Healthcheck im Docker-Image schlägt immer fehl — Ursache: `Dockerfile` ruft `/api/health` auf, die Route gibt es nicht — Prüfen: `ls app/api/health`.
- [unbekannt] `pnpm lint` meldet alte Fehler — Ursache: 4 alte Fehler in `eslint-suppressions.json`; maßgeblich ist `check.sh`, der Stop-Hook prüft wieder (ADR 0007) — Prüfen: `bash .claude/scripts/check.sh --force`.
- [unbekannt] Nur `pnpm-lock.yaml` ist als Lockfile gepflegt; `docs/archiv/` ist überholt, nicht als Quelle nehmen — Ursache: andere Lockfiles und Archivdokumente sind veraltet — Prüfen: `ls *lock*`.

## Versteckte Kopplungen

Stand: `pnpm cochange` am 2026-12-20. Kein Partner mit „KEIN Import“ und ≥ 30 % ist aktueller Code: Alle Treffer stammen aus den Umzugs-Commits (Pfade verschoben, Importe umgeschrieben) oder sind Doku. Beim Ändern trotzdem mitprüfen:

- `features/drills/actions/drills.ts` (nur Re-Exports) — ändert sich eine Action in `drills-read.ts` oder `drills-write.ts`, prüfen, dass die Datei sie weiter re-exportiert; ohne Re-Export fehlt sie für Importeure.
- `features/drills/actions/drills.ts`, `features/playlists/actions/playlists.ts`, `features/practice-plans/actions/practice-plans.ts` — `docs/KARTEN.md` und `docs/ARCHITECTURE.md` (je 67–86 %): beschreiben Actions und Pfade, bei Änderungen mitpflegen.
- `features/drills/actions/drills.ts` — `app/admin/settings/page.tsx`, `app/layout.tsx` (je 78 %, Umzugs-Commits, kein Import der Actions): Hängt nur an Verschiebungen, keine fachliche Kopplung.
- `prisma/models/drills.prisma` — keine Datei wurde mindestens 3-mal mitgeändert. Schemaänderungen laufen über `pnpm db:migrate`, danach `pnpm db:generate`.
