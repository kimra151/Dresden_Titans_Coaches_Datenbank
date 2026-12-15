# Product

<!-- impeccable:product-schema 1 -->

Maßgeblich für Nutzer und Abläufe, andere Dokumente verweisen hierher. Abgeleitet aus dem Code und dem Auftrag für Epic 7, Stand 15.12.2026. Die Nutzungssituation unter „Users“ hat der Nutzer bestätigt, den Rest noch nicht eigens. Liest das Plugin `impeccable`, Aussehen steht in `DESIGN.md`.

## Platform

web

## Users
Coaches der Dresden Titans und Admins, nur mit Login. Sie nutzen den Vault in Kombination: Am Schreibtisch bereiten sie das Training vor, in der Halle bedienen sie das Handy oft mit einer Hand und bei schlechtem Netz. Beide Situationen zählen gleich viel.

## Product Purpose
Der Coaches Vault sammelt Übungen mit Video, Trainingspläne, Playlists, Fortbildungen und Ressourcen des Vereins. Drei Abläufe müssen am schnellsten gehen:
- A: Drill suchen, filtern, Video ansehen
- B: Trainingsplan des Tages öffnen und in der Halle ablesen
- C: Drill zu Playlist oder Plan hinzufügen

Wichtig ist dem Nutzer außerdem: Einen Trainingsplan kann man als Datei speichern und drucken. Speichern als PDF (A4) gibt es im Plan-Editor, gedruckt wird bisher nur über diese Datei.

## Current Features
Was es heute gibt, aus dem Code gelesen am 15.12.2026. Bei neuen Funktionen mitändern. Technik je Bereich steht in `ARCHITECTURE.md`.

**Für alle Coaches**
- Startseite: nächste Einheiten und letzte Trainingspläne
- Drills: Suche, Filter, Schnellfilter, Favoriten, Video, Ablauf, Coaching Points und typische Fehler
- Playlists: anlegen, sortieren, privat halten, mit dem Team oder allen teilen, in einen Trainingsplan übernehmen
- Trainingspläne: Woche, Monat und Liste, Editor mit Drills und eigenen Übungen, Uhrzeiten, Notizen, duplizieren, als PDF speichern. Jeder sieht nur seine eigenen.
- Resources und Fortbildungen: ansehen und filtern, Fortbildungen als gesehen markieren
- Profil: Name, Bild, Team, E-Mail-Benachrichtigungen, eigene Einreichungen

**Je nach Rolle** (Jugendcoach, Coach, Headcoach, Admin)
- Drills einreichen: ab Coach. Ein Admin prüft und gibt frei, lehnt ab oder fordert Änderungen an.
- Nur Admins: Übersicht, Inhalte, Prüfung, Coaches und Einladungen, Auswertung mit CSV und PDF, Einstellungen mit Wartungsmodus, Pflege von Resources und Fortbildungen

**Fehlt noch oder ist nur Entwurf**
- Ablauf B: Ein Plan öffnet sich noch immer im Editor. Beschlossen ist ein Umschalter: „Ablauf“ zum Lesen in der Halle, „Bearbeiten“ für den Editor (Epic 7, Phase 3b).
- Ablauf C: Aus der Drill-Ansicht geht es nur in eine Playlist. In einen Plan kommt ein Drill nur über den Plan-Editor.
- Drucken ohne Umweg über die PDF-Datei, Pläne mit anderen Coaches teilen, Nutzung ohne Netz
- Startseite: „Weiterlernen“, „Meine Playlisten“ und „Neue Übungen“ zeigen Beispieldaten.
- `/toolbox/plans` ist ein Entwurf mit Beispieldaten und steht nicht im Menü.

## Positioning
Internes Arbeitswerkzeug des Vereins mit eigenen, geprüften Übungen. Kein öffentliches Produkt: kein Hero, kein Newsletter, kein Social Proof.

## Constraints
- Sprache der Oberfläche ist Deutsch, Basketball-Begriffe wie Closeout oder Drill bleiben.
- Farben und Schriften des Vereins sind gesetzt.
- Rollen und Rechte bleiben unverändert, siehe `docs/ARCHITECTURE.md`.
- WCAG AA, Tippflächen mindestens 44 × 44 px.
- Kein Dark Theme.
