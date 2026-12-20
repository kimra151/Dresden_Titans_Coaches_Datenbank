# Bekannte Probleme

Vor jeder Fehlersuche hier nachsehen. Behobenes löschen, Neues ergänzen.

- Resources und Fortbildungen: Löscht oder ersetzt ein Admin einen Eintrag mit PDF, bleibt die Datei in R2 liegen (wie bei Videos). Scheitert das Speichern nach dem Upload und schließt der Admin das Fenster, bleibt sie ebenfalls ungenutzt. Je Seite zeigt die Liste höchstens 200 Einträge, ohne Seitenwechsel (`MAX_RESOURCES`). Wechselt ein Eintrag von `CLINIC` zu einer anderen Art, bleiben die Gesehen-Markierungen unsichtbar in der Tabelle.
- Ohne erreichbare Datenbank antwortet `/admin` mit 500 (`app/admin/layout.tsx`), eine `app/error.tsx` gibt es nicht.
- Scheitert der Mailversand, steht das nur im Server-Log, einen zweiten Versuch gibt es nicht.
- Vorschaubilder werden unverkleinert geladen (`unoptimized`). Scheitert das Speichern eines Drills, bleiben Video und Bild ungenutzt in R2. Das Upload-Limit (5 pro Minute) zählt je Server-Prozess.
- Bisherige Playlists mit „Öffentlich“ oder „Team“ werden mit diesem Stand wirklich für andere sichtbar. Geteilte Playlists: nur die 60 neuesten. `User.team` ist bei bestehenden Usern leer, bis Profil oder Team gespeichert wird.
- Löschen eines Users in Clerk löscht per Webhook auch seine Drills, Playlists und Pläne.
- Noch ohne Oberfläche: Beschreibung, Tags, Entwürfe.
- Die Menüpunkte `/movement` und `/workouts` sind aus `features/shell/components/Sidebar.tsx` entfernt, bis es die Seiten gibt. Im Produktions-Build endete ihr Vorladen nie, deshalb scheiterte ein Browser-Test (`networkidle`) nur auf `test-prod`. Seitdem laufen alle Browser-Tests auch im Produktions-Build durch.
- Next 16.5.1 liefert in der abgefangenen Route `app/drills/@modal/(.)[id]/page.tsx` den Parameter mit Routenmarker (`(.)(.)d1` statt `d1`). Die Seite entfernt ihn, `e2e/navigation.e2e.ts` prüft es. Nach einem Update von Next prüfen, ob das wegfallen kann. Weitere abgefangene Routen brauchen dasselbe.
- Der Healthcheck im `Dockerfile` ruft `/api/health` auf, das es nicht gibt.
- Auf der Startseite (`app/page.tsx`) sind „Weiterlernen“, „Meine Playlisten“ und „Neue Übungen“ noch Beispieldaten ohne Ziel, auch der Knopf „Jetzt starten“ tut nichts. Begrüßung und Trainingspläne sind echt.
- Lint: 4 alte Fehler stehen in `eslint-suppressions.json`. Der Stop-Hook prüft wieder (ADR 0007). Gepflegt ist nur `pnpm-lock.yaml`. `docs/archiv/` ist überholt, nicht als Quelle nehmen.
