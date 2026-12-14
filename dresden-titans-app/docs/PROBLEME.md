# Bekannte Probleme

Vor jeder Fehlersuche hier nachsehen. Behobenes löschen, Neues ergänzen.

- **Anzeige hängt nach Neuladen**: Lädt sich `/drills` unter derselben Adresse neu (`refresh()`, `revalidatePath`, `router.refresh()`), bleibt oft der alte Stand stehen, die Daten sind gespeichert. Filterklicks sind nicht betroffen.
- Ohne erreichbare Datenbank antwortet `/admin` mit 500 (`app/admin/layout.tsx`), eine `app/error.tsx` gibt es nicht.
- Scheitert der Mailversand, steht das nur im Server-Log, einen zweiten Versuch gibt es nicht.
- Vorschaubilder werden unverkleinert geladen (`unoptimized`). Scheitert das Speichern eines Drills, bleiben Video und Bild ungenutzt in R2. Das Upload-Limit (5 pro Minute) zählt je Server-Prozess.
- Bisherige Playlists mit „Öffentlich“ oder „Team“ werden mit diesem Stand wirklich für andere sichtbar. Geteilte Playlists: nur die 60 neuesten. `User.team` ist bei bestehenden Usern leer, bis Profil oder Team gespeichert wird.
- Löschen eines Users in Clerk löscht per Webhook auch seine Drills, Playlists und Pläne.
- Noch ohne Oberfläche: Beschreibung, Tags, Entwürfe.
- Die Menüpunkte `/movement` und `/workouts` in `components/Sidebar.tsx` haben keine Seite. Im Produktions-Build endet ihr Vorladen nie, deshalb scheitert ein Browser-Test (`networkidle`) nur auf `test-prod`. Mögliche Spur für den Hänger oben. Der Healthcheck im `Dockerfile` ruft `/api/health` auf, das es nicht gibt.
- `app/page.tsx` begrüßt jeden Nutzer fest mit „Steve“ (Zeile 57) und verlinkt dreimal auf `/plans` (Zeile 71, 116, 167). Die Seite gibt es nicht, gemeint ist `/practice-plans`.
- Lint: 31 alte Fehler stehen in `eslint-suppressions.json`. Der Stop-Hook prüft wieder (ADR 0007). Gepflegt ist nur `pnpm-lock.yaml`. `docs/archiv/` ist überholt, nicht als Quelle nehmen.
