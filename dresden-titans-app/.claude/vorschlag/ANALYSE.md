# Analyse: Coaches Vault (dresden-titans-app)

Grundlage: `projekt-ueberblick.txt` vom 20.12.2026. Inhalte von `.claude/rules`, `.claude/agents`, `check.sh` und `docs/` waren nicht dabei; die prüft Phase 0.

## 1. Was schon gut ist

| Baustein | Warum gut | Beleg |
|---|---|---|
| Kurze AGENTS.md mit Befehlen, Stolperfallen, „Nachschlagen nur bei Bedarf“ | Operative Form ohne Übersichtstext | Gloaguen 2026, Lulla 2026 |
| Skills (adr, design, handoff, projektkarte) | Nur Name und Beschreibung dauerhaft geladen | Claude-Code-Doku |
| Subagenten (scout, umsetzer, reviewer, test-runner) | Prüfung mit frischem Kontext | ProjectGen 2025 |
| `docs/PROBLEME.md` „vor jeder Fehlersuche“ | Ursachen-Gedächtnis | STRATUM 2026 |
| `check.sh` als ein zentraler Prüfbefehl | Ideal für Schutzgeländer | SWE-agent 2024 |

## 2. Was Tokens kostet oder riskant ist

1. **`.claude/rules/` ohne `paths:`** werden bei jedem Start geladen. → Phase 1b.
2. **Große Dateien:** `SubmitContentModal.tsx` 843, `PlaylistDetailView.tsx` 662, `FilterBar.tsx` 613, `features/drills/actions/drills.ts` 509, `AdminContentTable.tsx` 464 Zeilen. → Phasen 2/3.
3. **Code eines Bereichs auf drei Ordner verteilt:** `components/<bereich>/`, `shared/actions/<bereich>.ts`, `lib/<bereich>-*.ts` plus Sammelordner `features/drills/`, `features/drills/`. → Ordnerumbau (Abschnitt 3).
4. **Prisma-Schema:** eine Datei mit 382 Zeilen, 0 `///`-Beschreibungen, einige veraltete oder widersprüchliche Kommentare. → Abschnitt 4.
5. **`docs/STATUS.md`** wird sehr oft mitgeändert; Doku nach jeder Aufgabe kostet Output-Tokens. → Phase 0 prüft.
6. **Next.js-Block** (Doku in node_modules vor dem Schreiben lesen): sinnvoll bei Next 16, kostet Lesevorgänge. Unverändert lassen.
7. **Datenbank:** `DATABASE_URL` kann die echte Datenbank sein. Alle automatisierten Schritte sperren Datenbankzugriffe.

## 3. Ordnerumbau

### Zielstruktur

```
app/                         nur Routen (page, layout, loading, route), ruft Features auf
features/
  drills/                    components/, actions/, Logik als .ts, Tests daneben
  playlists/  practice-plans/  resources/  profile/  admin/  auth/
  shell/                     AppShell, Header, Sidebar, BottomNav, AppSettingsContext
shared/                      lib/ (prisma, mail, r2, upload, labels …), hooks/, actions/
components/ui/               shadcn, bleibt (components.json zeigt dorthin)
prisma/schema.prisma + prisma/models/<domäne>.prisma
```

Beispiel drills: `features/drills/components/FilterBar.tsx` → `features/drills/components/FilterBar.tsx`, `features/drills/actions/drills.ts` → `features/drills/actions/drills.ts`, `features/drills/search.ts` + Test → `features/drills/search.ts` + `search.test.ts`, `features/drills/validation.ts` → `features/drills/validation.ts`. Vollständige Liste: `.claude/umzug-plan.json` (137 Dateien, 9 Gruppen).

### Was die Belege sagen und was nicht

| Quelle | Ergebnis | Folgerung für den Umbau |
|---|---|---|
| SWE-bench-Live 2025 (arXiv:2505.23419) | Ab 3 geänderten Dateien oder mehr als 100 Zeilen pro Patch sinkt die Erfolgsquote unter 10 %. | Code, der zusammen geändert wird, an einen Ort. |
| RepoMirage 2026 (arXiv:2605.26177) | Gelöste Aufgaben sind lokal: Bei GPT-5 lesen 88 % höchstens 3 Dateien. | Ein Feature-Ordner als Suchraum. |
| *Does Code Cleanliness Affect Coding Agents?* 2026 (arXiv:2605.20049) | Claude Code, 660 Läufe: Die Erfolgsquote blieb gleich (0,913 vs. 0,921), aber sauberer Code brauchte 7,1 % weniger Input-, 8,5 % weniger Output-Tokens und 33,8 % weniger erneutes Öffnen von Dateien; bei Aufgaben über mehrere Module −10,7 % Input. | **Der Umbau spart vor allem Tokens und Irrwege, er macht den Agenten nicht klüger.** |
| Kang et al. 2024 (arXiv:2407.11406) | Modularität an sich verbessert Codegenerierung nicht. | Nicht in Mini-Dateien zerlegen; keine zusätzlichen Schichten. |
| Eigenes Testprojekt (agent-setup) | Sammeldateien (`types/index.ts`, `helpers.ts`) wachsen mit dem Projekt und kosten jede Aufgabe mehr; Feature-Ordner bleiben konstant. Bei einer Umbenennung quer durch alle Bereiche musste B 6 statt 4 Dateien ändern. | Sammelordner `lib/validations`, `lib/types` auflösen. Querschnittsaufgaben bleiben etwas teurer. |
| Thoughtworks Radar 2026; LSP-Studie 2026 (arXiv:2608.13568) | Mechanische Refactorings deterministischen Werkzeugen überlassen: weniger erfundene Änderungen, weniger Tokens; Referenzsuche per Sprachwerkzeug präziser (0,76 → 1,00). | Imports schreibt `umzug.mjs` um, nicht der Agent. |

**Ehrliche Einordnung:** Die stärkste Wirkung ist weniger Suchen und weniger Wiederöffnen, also weniger Tokens. Eine höhere Erfolgsquote durch die Ordnerstruktur ist nicht belegt. Phase 5 misst beides für dein Projekt.

### Designentscheidungen

- **Keine `index.ts`-Sammelexporte.** In Next.js mischen sie leicht Server- und Client-Code ("use server"/"use client"), und im Testprojekt kosteten zusätzliche Vertragsdateien bei kleinen Aufgaben 19–25 % mehr Lesen.
- **Tests neben dem Code** (`search.ts` + `search.test.ts`). Der Agent findet den passenden Test ohne Suche; die Karte nennt den Testbefehl je Domäne (wie bei RIG).
- **Schichten per ESLint erzwungen:** `shared/` und `components/ui/` importieren nie aus `features/`; Features nie aus `app/`. Erzwingen statt beschreiben (SWE-agent).
- **`components/ui/` bleibt**, weil shadcn per `components.json` dorthin generiert.
- **Eine Domäne pro Sitzung, Blätter zuerst, `drills` (Knotenpunkt) spät.** Jede Sitzung bleibt klein und einzeln zurücknehmbar (Laban 2026: Aufträge nicht über viele Nachrichten verteilen).

### Getestet

An einer **kompilierbaren** Nachbildung (189 Code-Dateien mit allen Pfaden aus dem Überblick, echten Exporten und Importen als Alias, relativ, `import type`, Re-Export, dynamischem Import und CSS-Import):

- Alle 9 Gruppen nacheinander umgezogen: **532 Importe** umgeschrieben, nach **jeder** Gruppe `tsc` fehlerfrei und alle Importe auflösbar.
- Doku-Pfade (`docs/ARCHITECTURE.md`) und `eslint-suppressions.json` automatisch angepasst; ein zweiter Lauf ändert nichts.
- `lib/` danach leer, `components/` enthält nur `ui/`.
- Domänen-Karte erkennt die neue Struktur (0 Dateien ohne Domäne); ESLint-Schichtenregeln melden Verstöße.
- `pnpm test` mit Mustern für alte und neue Ordner gleichzeitig funktioniert (Node-Test-Runner überspringt leere Muster).

Nicht abgedeckt: Next.js-Laufzeitverhalten (Routen, Server Actions im Browser). Deshalb nach jeder Gruppe die App einmal starten.

## 4. Prisma

| Quelle | Ergebnis | Umsetzung |
|---|---|---|
| Prisma-Doku | Multi-File-Schema ist seit v6.7 allgemein verfügbar; Prisma empfiehlt, Modelle nach Domäne zu gruppieren. `migrations/` muss neben der `schema.prisma` mit der Datenquelle liegen. | 6 Domänen-Dateien + Haupt-Datei; `migrations/` bleibt. |
| Prisma-Doku | Nur `///`-Kommentare stehen im Schema-Modell (AST); `//` sind nur für Leser. | Feldbeschreibungen als `///`. |
| Wretblad et al. 2024 (NeurIPS-Workshop; arXiv:2408.04691) | Spaltenbeschreibungen verbessern die Genauigkeit von Text-to-SQL deutlich, vor allem bei wenig aussagekräftigen Spalten. | Mehrdeutige Felder beschrieben (z. B. `players`, `duration`, `startTime`, `role`, `searchVector`). |
| Vitale et al. 2026 (ICPC; arXiv:2601.23059) | Kommentare helfen LLMs beim Beheben von Fehlern, aber nur wenn sie vollständig und korrekt sind. | Veraltete und widersprüchliche Kommentare korrigiert. |
| Radmanesh et al. 2024 (arXiv:2409.10781) | Inkonsistente Kommentare hängen mit neu eingeführten Fehlern zusammen (Studie mit GPT-3.5). | „NEU:“-Markierungen, „Benötigt Prisma 5+“ entfernt. |
| Du et al. 2025 | Länge des Kontexts kostet Genauigkeit. | Größte Schema-Datei 195 statt 382 Zeilen; `pnpm map <domäne>` zeigt nur die genutzten Modelle. |

**Konkrete Korrekturen:**
- `Drill.duration Int` hatte den Kommentar `z.B. "10 Min" oder "20-30"` (Text-Beispiel für ein Zahlenfeld). Jetzt mit „PRÜFEN: Einheit“ markiert; Phase P klärt es am Code.
- „NEU:“ bei `User.email`, `User.status`, `Drill.deletedAt`, `CategoryConfig` entfernt; `deletedAt` erklärt jetzt, dass die Bibliothek auf `null` filtert.
- `User.role` verweist auf die Rollen-Logik; Phase P trägt die erlaubten Werte ein.
- `CategoryConfig.key` als Name eines `Category`-Werts beschrieben.
- 56 Felder/Modelle beschrieben (vorher 0).

**Geprüft:** Mit Prismas eigenem Schema-Parser (WebAssembly-Version des Prisma-6.19-Engines) haben altes und neues Schema denselben Fingerabdruck des Datenmodells (`73ee0bb42e9b6bb3`): 17 Modelle, 7 Enums, alle Felder, Attribute und Indizes identisch. **Es entsteht keine Migration.**

**Bewusst nicht geändert** (würde Migrationen an der echten Datenbank erfordern, eigene Entscheidung):
- `User.role` als `String` statt Enum.
- Freitext-Felder in `PracticePlan` (`duration` "90+30", `playerCount`, `courtCount`) und `Drill.players`.
- `CategoryConfig.key` ohne Fremdschlüssel auf das `Category`-Enum.

Diese machen dem Agenten das Leben schwerer (er muss Formate raten), aber eine Datenänderung an der echten Datenbank sollte nicht Teil einer Werkzeug-Optimierung sein.

## 5. Bewusst NICHT empfohlen

- **`node_modules` und `prisma/migrations` für den Agenten sperren:** Die Next-Doku liegt in `node_modules`, die Volltextsuche ist in einer Migration definiert.
- **Community-Werkzeuge** (token-savior, caveman usw.): nur nach eigener Messung.
