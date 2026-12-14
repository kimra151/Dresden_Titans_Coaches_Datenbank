# Einrichtung (ca. 20 Minuten)

## 1. Projekt anlegen
```bash
cp -r claude-projekt-vorlage mein-projekt && cd mein-projekt
git init && chmod +x .claude/scripts/*.sh
cp CLAUDE.local.md.example CLAUDE.local.md
cp .claude/settings.local.json.example .claude/settings.local.json
code .
```
VS Code schlägt die Claude-Code-Erweiterung vor (`.vscode/extensions.json`) → installieren.
Windows: Skripte und Hooks sind Bash → Git Bash oder WSL nutzen.

## 2. An deinen Stack anpassen
- `CLAUDE.md`: Platzhalter `<...>` ersetzen. Unter ~60 Zeilen bleiben.
- `.claude/scripts/check.sh`: Test-/Lint-Befehle prüfen – deine „Definition of Done“.
- Optional `jq` installieren (Format-Hook nutzt es, sonst python3).

## 3. Plugins installieren (Sparen ab Tag 1)
```bash
bash .claude/scripts/setup-plugins.sh
```
Installiert nach Rückfrage das passende offizielle LSP-Plugin und weitere Plugins. kompactor überspringen (ADR 0007).
Danach Claude Code neu starten.
Hinweis: LSP-Plugins laufen in Terminal- und VS-Code-Sitzungen, nicht in Cloud-Sitzungen.

## 4. Prüfen, ob alles greift
- `/context all` → CLAUDE.md und Regeln geladen?
- `/hooks` → PostToolUse- und Stop-Hook sichtbar?
- `/plugin` → Tab **Errors** leer?
- Claude bitten, einen Typfehler einzubauen und zu beheben → Zeile „Found N new diagnostic issues“ erscheint.
- Claude bitten, `.env` zu lesen → muss blockiert werden.
- `/usage` → Baseline in docs/PLUGINS.md eintragen.

## 5. Arbeitsrhythmus (hier liegt die größte Ersparnis)
- **Eine Aufgabe pro Sitzung.** Fertig → `/handoff` → `/clear`. (`/clear` kostet nichts, `/compact` schon.)
- **Konkret fragen:** „Validierung in auth.ts login()“ statt „verbessere den Code“.
- **Große Aufgaben:** Shift+Tab → Plan-Modus, Plan prüfen, dann umsetzen.
- **Falsche Richtung?** Sofort Esc, ggf. `/rewind`.
- **Modell:** Standard für Komplexes; für Routine `/model sonnet`, bei Kleinkram `/effort low`.
- **Modelle arbeiten zusammen:** Claude verteilt Suche, Umsetzung und Review selbst auf Subagents (`.claude/rules/claude-workflow.md`, ADR 0007).
- **Prüfung:** läuft nach Codeänderungen automatisch. Von Hand: `bash .claude/scripts/check.sh --force`, pausieren: Datei `.claude/check-disabled` anlegen.
- **Nach einer Pause > Cache-Lebensdauer** kostet die erste Nachricht den vollen Kontext → lieber `/handoff` + `/clear` vor der Pause.
- **Monatlich:** `/usage` (Empfehlungen, Taste `f`), `/doctor prompt-audit`, Projektkarte aktualisieren.

## 6. Kontext-Wächter (automatisch aktiv)
- **Statuszeile** (nur im Terminal, nicht in der Desktop-App) zeigt die Kontextfüllung: grün < 70 %, gelb ab 70 %, rot ab 85 % (100 % = Claude Code kompaktiert).
- **Ab 70 %** bekommt Claude einmal je Sitzungsstart oder Kompaktierung die Anweisung, nach der aktuellen Aufgabe `handoff` auszuführen und dir `/clear` zu empfehlen. **Ab 85 %** sofort. Gemessen wird bei jeder deiner Nachrichten, füllt sich der Kontext während eines langen Auftrags, kompaktiert Claude Code ohne Warnung.
- **Nach `/clear`** (und bei jedem Start oder nach einer Kompaktierung) lädt ein Hook `docs/STATUS.md` automatisch – der neue Chat kennt den Überblick.
- Schwellen ändern: in `.claude/settings.json` unter `"env"` z. B. `"CTX_WARN": "60"`, `"CTX_CRIT": "80"`.
- `/clear` selbst musst du tippen: Hooks können keine Befehle auslösen. Vergisst du es, greift die eingebaute Auto-Kompaktierung, und der Hook lädt danach trotzdem den Stand.
- Die Projekt-Statuszeile ersetzt die von Plugins.
- Braucht `python3` (unter Windows ggf. `python` – dann in `.claude/settings.json` anpassen).
