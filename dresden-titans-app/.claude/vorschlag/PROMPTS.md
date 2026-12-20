# Prompts für Claude Code: Coaches Vault optimieren

## Ablauf auf einen Blick

| Phase | Was | Sitzungen | Ändert Anwendungscode? |
|---|---|---|---|
| 0 | Bestandsaufnahme | 1 | nein |
| 1a / 1b | Werkzeuge einbauen, Anweisungen verschlanken | 2 | nein |
| P | Prisma-Schema nach Domänen aufteilen und dokumentieren | 1 | nein (Datenmodell identisch) |
| U0 | Umbau vorbereiten | 1 | Konfiguration |
| U1–U9 | Ordnerumbau, eine Domäne pro Sitzung | 9 | ja (nur verschieben) |
| U10 | Umbau abschließen | 1 | Aufräumen |
| 2 / 3 | Große Dateien aufteilen | 1 je Datei | ja |
| 4 | Gedächtnis schärfen | 1 | nein |
| 5 | Messen | – | nein |

## Regeln für jede Phase

- **Neue Sitzung pro Phase** (`/clear`). Ein Prompt = ein vollständiger Auftrag.
- **Vorher:** `git status` sauber. Einmalig vor Phase 1: `git switch -c agent-setup`.
- **Nachher:** `bash .claude/scripts/check.sh --force` grün, dann **selbst committen**. Ein Commit pro Phase bzw. Domäne, damit du jede Phase einzeln zurücknehmen kannst.
- **Effort:** Phasen 0/1/P/U `/effort medium`; Phasen 2/3 `/effort high` und Plan-Modus (Shift+Tab).
- **Läuft etwas schief:** Esc, `git restore .` bzw. `git reset --hard`, neu starten. Nicht lange nachkorrigieren.

**Vorbereitung (einmal, von Hand):**

```bash
cp -r titans-setup/.claude/scripts/* <projekt>/.claude/scripts/
cp titans-setup/.claude/domains.json titans-setup/.claude/umzug-plan.json <projekt>/.claude/
cp -r titans-setup/.claude/vergleich <projekt>/.claude/
cp -r titans-setup/vorschlag <projekt>/.claude/vorschlag
```

---

## Phase 0: Bestandsaufnahme (nur lesen)

Erst von Hand: `/context` (Zahlen notieren) und `/doctor prompt-audit`. Danach:

```
Ziel: Bestandsaufnahme der Agent-Konfiguration, OHNE etwas zu ändern.
Ort: CLAUDE.md, AGENTS.md, .claude/rules/, .claude/agents/, .claude/skills/, .claude/settings.json, .claude/scripts/check.sh, .claude/scripts/context_guard.py
Regeln:
- Liste jede Datei, die bei JEDEM Sitzungsstart geladen wird, mit Zeilenzahl (CLAUDE.md, AGENTS.md, Regeln ohne `paths:`-Frontmatter).
- Für jede Regel in .claude/rules/: hat sie `paths:`? Wenn nein: Vorschlag für Pfade NACH dem Umbau (features/**, shared/**, prisma/**; siehe .claude/vorschlag/AGENTS.md, Abschnitt Struktur-Regeln).
- Prüfe claude-workflow.md: Verlangt eine Regel, nach jeder Aufgabe Doku (z. B. docs/STATUS.md) zu aktualisieren? Zitiere die Stelle.
- Für jeden Subagenten: Modell und erlaubte Antwortlänge.
- Was macht check.sh (Befehle der Reihe nach)? Was macht context_guard.py?
- Welche Hooks und Berechtigungen stehen in .claude/settings.json?
- Welche Dateien verweisen auf Pfade unter lib/ oder components/ außerhalb von Code (Dockerfile, next.config.ts, components.json, .claude/, docs/)? Nur auflisten.
Fertig, wenn: ein Bericht mit höchstens 45 Zeilen vorliegt plus eine Liste konkreter Änderungsvorschläge.
Nicht anfassen: alle Dateien.
```

---

## Phase 1a: Werkzeuge einbauen

```
Ziel: Die Werkzeuge aus .claude/vorschlag/ einbauen, ohne Anwendungscode zu ändern.
Ort: .claude/settings.json, package.json, .claude/scripts/check.sh
Regeln:
- .claude/vorschlag/settings.merge.json in .claude/settings.json EINARBEITEN (Bestehendes bleibt; Deny-Regeln und PreToolUse-Hook ergänzen; "outputStyle": "Concise").
- Aus .claude/vorschlag/package-scripts.json nur den Block "scripts" in package.json ergänzen. "test" noch NICHT ändern.
- In check.sh nach den bestehenden Prüfungen `pnpm map:check` und `pnpm sizes:check` ergänzen, im Stil der vorhandenen Schritte.
- `pnpm map:build`. Meldet es Dateien ohne Domäne: in .claude/domains.json der fachlich passenden Domäne zuordnen (nicht "shared" als Sammelbecken).
- `node .claude/scripts/file-size-report.mjs --baseline`.
- Ausgabe von `pnpm map drills` und `pnpm sizes` je in höchstens 15 Zeilen zusammenfassen.
Fertig, wenn: check.sh grün (bis auf bekannte Lint-Warnungen) und `pnpm map:check` "aktuell" meldet.
Nicht anfassen: app/, components/, lib/, prisma/, docs/.
```

## Phase 1b: Anweisungen verschlanken

Vorschlagsliste aus Phase 0 in die Nachricht einfügen.

```
Ziel: Was bei jedem Start geladen wird, auf das Nötige verkleinern, ohne Wissen zu verlieren.
Ort: AGENTS.md (bzw. CLAUDE.md, je nachdem wo der Inhalt steht), .claude/rules/, .claude/agents/test-runner.md
Regeln:
- Regeln, die nur einen Teil des Codes betreffen, bekommen `paths:`-Frontmatter. Weil der Ordnerumbau folgt, ALTE und NEUE Pfade eintragen (z. B. prisma.md: prisma/**, shared/actions/**, features/**/actions/**). Inhalt nicht kürzen. Vorschläge: <Liste aus Phase 0>
- AGENTS.md: Abschnitt "Befehle" aus .claude/vorschlag/AGENTS.md übernehmen. Den Abschnitt "Struktur-Regeln" erst in U10 übernehmen. Der Next.js-Block zwischen BEGIN/END bleibt Zeichen für Zeichen gleich.
- .claude/agents/test-runner.md: `model: haiku`; Antwort höchstens 15 Zeilen (Ergebnis, je Fehler Name + Datei:Zeile + erste Meldung); keine Dateien ändern.
- Falls claude-workflow.md Doku-Updates nach JEDER Aufgabe verlangt: auf "am Ende eines größeren Arbeitspakets" ändern.
Fertig, wenn: `/doctor prompt-audit` keine neuen Widersprüche meldet, check.sh grün. Tabelle: Datei | bei Start geladen vorher/nachher | Zeilen.
Nicht anfassen: Anwendungscode, Skills, docs/.
```

→ Danach: `git branch messung-nur-setup` (für Phase 5).

---

## Phase P: Prisma-Schema aufteilen und dokumentieren

Die fertigen Dateien liegen in `.claude/vorschlag/prisma/`. Sie sind gegen dein hochgeladenes Schema geprüft: identisches Datenmodell (gleicher Fingerabdruck), nur Aufteilung und Kommentare unterscheiden sich.

```
Ziel: prisma/schema.prisma in Domänen-Dateien aufteilen und Felder dokumentieren, OHNE das Datenmodell zu ändern.
Ort: prisma/, package.json, .claude/vorschlag/prisma/
Regeln:
- Zuerst prüfen, ob prisma/schema.prisma seit dem Vorschlag geändert wurde: Modelle, Felder, Attribute und Indizes in prisma/schema.prisma mit .claude/vorschlag/prisma/** vergleichen. Unterschiede in die Vorschlagsdateien übernehmen und mir auflisten.
- Die alte Datei sichern: `cp prisma/schema.prisma /tmp/schema-alt.prisma`.
- .claude/vorschlag/prisma/schema.prisma nach prisma/schema.prisma und .claude/vorschlag/prisma/models/*.prisma nach prisma/models/ kopieren. prisma/migrations/ bleibt, wo es ist.
- In package.json den Top-Level-Eintrag "prisma": { "schema": "prisma" } ergänzen (aus .claude/vorschlag/package-scripts.json, Schlüssel prisma-multi-file).
- Jeden Kommentar mit "PRÜFEN" gegen den Code klären (z. B. Einheit von Drill.duration: Formular, Validierung, Anzeige). Den Kommentar dann korrigieren und "PRÜFEN" entfernen. Ebenso die erlaubten Werte von User.role aus der Rollen-Logik in den Kommentar übernehmen.
- Prüfen: `pnpm exec prisma validate`, dann `pnpm exec prisma migrate diff --from-schema-datamodel /tmp/schema-alt.prisma --to-schema-datamodel prisma --exit-code` (Exit-Code 0 = keine Änderung am Datenmodell). Akzeptiert der Befehl den Ordner nicht, melde mir die Fehlermeldung, statt etwas anderes zu versuchen.
- `pnpm db:generate`, dann check.sh.
Fertig, wenn: validate ok, migrate diff ohne Änderung (Exit 0), check.sh grün, KEIN neuer Ordner unter prisma/migrations/.
Nicht anfassen: prisma/migrations/, Datenbank. Kein `pnpm db:migrate`, kein `prisma db push`.
```

Prüfe danach von Hand: `ls prisma/migrations` unverändert.

---

## Phase U0: Ordnerumbau vorbereiten

```
Ziel: Alles vorbereiten, damit die Domänen einzeln umziehen können, ohne Code zu verschieben.
Ort: .claude/umzug-plan.json, package.json, eslint.config.mjs, .claude/domains.json
Regeln:
- `pnpm umzug --gruppe resources --dry` usw. für ALLE Gruppen in der Reihenfolge aus .claude/umzug-plan.json ausführen. Meldet eine Gruppe "fehlt" oder "nicht im Plan": Plan ergänzen (Ziel nach den Struktur-Regeln in .claude/vorschlag/AGENTS.md). Dateien direkt in lib/ oder components/, die in keiner Gruppe stehen, ebenfalls einer Gruppe zuordnen.
- Prüfe jede Zieldatei im Plan auf fachliche Passung; bei Zweifeln (z. B. shared/actions/uploadFileToR2.ts nach shared/ oder drills?) `pnpm cochange <datei>` und die Importeure ansehen und mir die Entscheidung begründen.
- package.json: "test" auf den Wert von "test-waehrend-umbau" aus .claude/vorschlag/package-scripts.json setzen. `pnpm test` muss dieselbe Anzahl Tests finden wie vorher.
- eslint.config.mjs: die Schichten-Regeln aus .claude/vorschlag/eslint.schichten.mjs ergänzen (Objekte ins defineConfig-Array kopieren).
- `pnpm umzug:pruefen` muss "alle Importe auflösbar" melden.
Fertig, wenn: alle Gruppen im Dry-Run ohne Warnungen, check.sh grün, Testanzahl gleich.
Nicht anfassen: Anwendungscode.
```

---

## Phasen U1–U9: eine Domäne pro Sitzung

Reihenfolge (Blätter zuerst, der Knotenpunkt `drills` spät, Basis-Code zuletzt): **resources → profile → auth → practice-plans → playlists → admin → drills → shell → shared**. Für jede Gruppe denselben Prompt mit dem Gruppennamen:

```
Ziel: Die Domäne <GRUPPE> laut .claude/umzug-plan.json in die neue Struktur verschieben, ohne Verhalten zu ändern.
Ort: Dateien der Gruppe <GRUPPE>; Importe überall.
Regeln:
- `pnpm umzug --gruppe <GRUPPE> --dry`. Bei Warnungen anhalten und mir berichten.
- Dann `pnpm umzug --gruppe <GRUPPE>` (verschiebt per git mv und schreibt Importe, Doku-Pfade und eslint-suppressions.json um). Importe NICHT von Hand ändern.
- `pnpm umzug:pruefen`, dann `bash .claude/scripts/check.sh --force` (über den Subagenten test-runner).
- Meldet ESLint einen Schichten-Verstoß (shared importiert features, oder features importiert app): NICHT die Regel abschalten. Stattdessen den Code an die richtige Stelle verschieben (fachliche Funktion aus shared/ in das Feature, Gemeinsames aus app/ nach features/ oder shared/). Ist das größer als ein paar Zeilen, anhalten und mir den Vorschlag zeigen.
- `pnpm map:build`.
Fertig, wenn: umzug:pruefen ok, check.sh grün, `git status` zeigt nur Umbenennungen und Import-Änderungen (Zusammenfassung mit `git diff --stat -M`, höchstens 10 Zeilen).
Nicht anfassen: Logik, Texte, Prisma, andere Gruppen.
```

Nach jeder Gruppe von Hand: App starten (`pnpm dev`) und die betroffenen Seiten einmal öffnen, dann committen.

---

## Phase U10: Umbau abschließen

```
Ziel: Reste des alten Layouts entfernen und alle Verweise auf die neue Struktur bringen.
Ort: package.json, .claude/domains.json, .claude/rules/, .claude/skills/, docs/ARCHITECTURE.md, AGENTS.md
Regeln:
- lib/ und components/ dürfen nur noch components/ui/ enthalten. Liegt noch etwas dort: mir zeigen, nicht selbst entscheiden.
- package.json: "test" auf "test-nach-umbau" aus .claude/vorschlag/package-scripts.json setzen. Gleiche Testanzahl wie vorher.
- .claude/domains.json: alte Einträge (lib/…, components/…) entfernen, nur features/<domäne>/, app/<route>/ und shared/ behalten. "pruefen" auf ["app", "features", "shared", "components", "proxy.ts"].
- .claude/rules/: in `paths:` die alten Pfade entfernen.
- .claude/skills/ und docs/: übrige Verweise auf alte Pfade suchen (`grep -rn "lib/\|components/" docs .claude --include=*.md`, außer components/ui) und korrigieren.
- AGENTS.md: Abschnitt "Struktur-Regeln" aus .claude/vorschlag/AGENTS.md übernehmen.
- docs/ARCHITECTURE.md: die Ordnerbeschreibung an die neue Struktur anpassen (kurz, höchstens 25 Zeilen für den Strukturteil).
- .claude/umzug-plan.json löschen; `pnpm map:build`; `node .claude/scripts/file-size-report.mjs --baseline`.
Fertig, wenn: check.sh grün, `pnpm map:check` aktuell, kein Treffer mehr für alte Pfade außer in docs/archiv/ und docs/decisions/.
Nicht anfassen: Anwendungscode-Logik, docs/archiv/, docs/decisions/ (Entscheidungen bleiben historisch).
```

Hinweis zur Historie: `git log --follow <datei>` zeigt die Historie über den Umzug hinweg; `pnpm cochange` nutzt das bereits.

---

## Phase 2: SubmitContentModal aufteilen (843 Zeilen)

Plan-Modus, `/effort high`.

```
Ziel: features/drills/components/SubmitContentModal.tsx (843 Zeilen) nach Verantwortung aufteilen, ohne Verhalten zu ändern.
Ort: features/drills/components/ und features/drills/. Zuerst `pnpm cochange features/drills/components/SubmitContentModal.tsx` und die Importeure suchen.
Regeln:
- Erst einen Plan zeigen: Teile (z. B. Formularzustand als Hook, Abschnitte als Komponenten, Upload- und Validierungslogik als .ts im Feature-Ordner), neue Dateien mit geschätzter Zeilenzahl.
- Pfad und Exporte von SubmitContentModal bleiben gleich, damit Importeure (z. B. ReviseDrillButton) unverändert funktionieren.
- Jede neue Datei unter 400 Zeilen; keine Mini-Dateien. Was immer gemeinsam geändert wird, bleibt zusammen.
- Texte, Klassen, Validierung und Server-Action-Aufrufe unverändert übernehmen.
- Danach `pnpm map:build` und `node .claude/scripts/file-size-report.mjs --baseline`.
Fertig, wenn: check.sh grün; `pnpm sizes` zeigt die Datei nicht mehr über 400; sag mir, welchen Ablauf ich von Hand prüfen soll.
Nicht anfassen: features/drills/actions/, Prisma, andere Features außer Importen.
```

## Phase 3: weitere große Dateien (je eine Sitzung)

Reihenfolge: `features/playlists/components/PlaylistDetailView.tsx` (662), `features/drills/components/FilterBar.tsx` (613), `features/drills/actions/drills.ts` (509); `features/admin/components/AdminContentTable.tsx` (464) nur bei klar getrennten Teilen.

```
Ziel: <DATEI> (<N> Zeilen) nach Verantwortung aufteilen, ohne Verhalten zu ändern.
Ort: <DATEI>; zuerst `pnpm cochange <DATEI>`.
Regeln:
- Erst Plan zeigen. Pfad und öffentliche Exporte bleiben gleich.
- Jede neue Datei unter 400 Zeilen; keine Mini-Dateien.
- Nur für actions/drills.ts: Neue Dateien mit Server-Actions beginnen mit "use server" und liegen in features/drills/actions/. Die bisherige Datei re-exportiert alle Actions. Reine Hilfsfunktionen ohne "use server" als .ts in features/drills/.
- Danach `pnpm map:build` und Ausnahmeliste aktualisieren.
Fertig, wenn: check.sh grün und `pnpm sizes` die Datei nicht mehr über 400 zeigt.
Nicht anfassen: Prisma, Datenbank, andere Features außer Importen.
```

---

## Phase 4: Gedächtnis schärfen

```
Ziel: docs/PROBLEME.md so strukturieren, dass ein Agent Ursachen schnell wiederfindet, ohne Inhalt zu verlieren.
Ort: docs/PROBLEME.md
Regeln:
- Format je Eintrag: `- [Datum] <Symptom> — Ursache: <Root Cause, Datei> — Prüfen: <Befehl/Test>`. Ohne Datum "[unbekannt]". Alte Pfade auf die neue Struktur aktualisieren.
- Was inzwischen ein Test oder check.sh abfängt: "[abgedeckt durch <Test>]" markieren, nicht löschen.
- Neuer Abschnitt "Versteckte Kopplungen": `pnpm cochange` für features/drills/actions/drills.ts, features/playlists/actions/playlists.ts, features/practice-plans/actions/practice-plans.ts und prisma/models/drills.prisma; Partner mit "KEIN Import" und ≥ 30 % je eine Zeile mit Grund.
Fertig, wenn: kein Inhalt fehlt (`git diff --stat`, Zahl der Einträge vorher/nachher).
Nicht anfassen: andere Dateien.
```

---

## Phase 5: Messen

1. 3–5 kleine, **noch offene** Aufgaben aus dem Backlog wählen (mind. eine Querschnittsaufgabe), je einen versteckten Abnahmetest unter `.claude/vergleich/abnahme/` schreiben, `aufgaben.example.json` → `aufgaben.json` ausfüllen.
2. Im Terminal (nicht in Claude Code):

```bash
pnpm agent:vergleich --branches main,messung-nur-setup --runs 3   # nur Werkzeuge/Anweisungen
pnpm agent:vergleich --branches main,agent-setup --runs 3         # komplett inkl. Prisma + Umbau
```

Läufe in Wegwerf-Worktrees ohne `.env`, Datenbank gesperrt. Kosten: Aufgaben × Branches × Läufe.

3. Auswerten: zuerst Erfolgsquote, dann Median-Kosten, Schritte, Output-Tokens, geänderte Dateien. Unterschiede unter ~15 % sind bei 3 Läufen kaum aussagekräftig.
