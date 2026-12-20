---
paths:
  - "shared/actions/**/*.ts"
  - "features/**/actions/**/*.ts"
  - "shared/actions/**/*.ts"
---

# Regeln für Server Actions
- Jede Action prüft selbst: zuerst `requireUser()`, bei Bedarf mit Recht (`requireUser("CAN_ADMIN")`). `proxy.ts` schützt Actions nicht.
- Alle Argumente kommen vom Browser und gelten als unsicher. Mit zod aus `features/drills/` oder dem passenden `lib/<thema>.ts` prüfen.
- Besitz gehört in die Abfrage (`where: { id, authorId: user.id }`), nie eine User-ID vom Aufrufer übernehmen.
- Sichtbarkeit nur über `visiblePlaylistWhere` und `VISIBLE_DRILL` aus `features/playlists/access.ts`, nicht nachbauen.
- Ergebnis als `{ success: true, … }` oder `{ success: false, error }` mit deutschem Text. Einzelheiten nur ins Server-Log.
- Nach dem Schreiben alle betroffenen Caches erneuern. Welche Tags und Pfade gelten, zeigen die Nachbar-Actions. Daten eines Users nie unter einem gemeinsamen Tag cachen.
