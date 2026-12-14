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
- **Ab 70 %** bekommt Claude einmal je Sitzungsstart oder Kompaktierung die Anweisung, nach der aktuellen Aufgabe `handoff` auszuführen und dir `/clear` zu empfehlen. **Ab 85 %** sofort. Gemessen wird bei jeder deiner Nachrichten. Mit dem Hook aus Abschnitt 7 auch nach jedem Werkzeugaufruf: Dann sichert Claude mitten im Auftrag und arbeitet weiter.
- **Nach `/clear`** (und bei jedem Start oder nach einer Kompaktierung) lädt ein Hook `docs/STATUS.md` automatisch – der neue Chat kennt den Überblick.
- Schwellen ändern: in `.claude/settings.json` unter `"env"` z. B. `"CTX_WARN": "60"`, `"CTX_CRIT": "80"`.
- `/clear` selbst musst du tippen: Hooks können keine Befehle auslösen. Vergisst du es, greift die eingebaute Auto-Kompaktierung, und der Hook lädt danach trotzdem den Stand.
- Die Projekt-Statuszeile ersetzt die von Plugins.
- Braucht `python3` (unter Windows ggf. `python` – dann in `.claude/settings.json` anpassen).

## 7. Von Hand in `.claude/settings.json` eintragen
In diesem Projekt erledigt. Für neue Projekte: Claude darf diese Datei nicht ändern. Beides ergänzen, nichts ersetzen:

1. Unter `hooks.PostToolUse` einen zweiten Eintrag, damit der Wächter auch in langen Aufträgen warnt:
```json
{ "hooks": [{ "type": "command", "command": "python3 \"${CLAUDE_PROJECT_DIR:-.}/.claude/scripts/context_guard.py\" tool" }] }
```
2. Unter `permissions.ask`, weil `git diff` und `git log` mit `--output` Dateien überschreiben und `git diff --no-index` jede Datei ausgibt, auch `.env`:
```json
"Bash(git *--output*)",
"Bash(git *--no-index*)"
```

Danach neue Sitzung starten und mit `/hooks` in einem Terminal prüfen.

**Was bleibt:** Regeln für Bash sind keine feste Grenze. Ein Skript, das `.env` selbst öffnet, hält nur die Sandbox auf (`"sandbox": { "enabled": true }`). Sie übernimmt die `Read`-Verbote, kann aber Netzwerk, Datenbank und `pnpm` stören. Deshalb erst ausprobieren.

## 8. Prüfung auf GitHub und Updates
- `.github/workflows/check.yml` (im Ordner über der App) führt bei jedem Push auf `main` und jedem Pull Request `check.sh --force` aus.
- `.github/dependabot.yml` schlägt einmal im Monat Updates als Pull Request vor.
- Updates von Next oder Prisma: im Branch des Updates `pnpm install`, dann die Browser-Tests (`.claude/rules/tests.md`), vor dem Übernehmen.
- Updates von Clerk: Login, Abmelden und eine geschützte Seite von Hand prüfen. Die Testumgebung ersetzt Clerk und `proxy.ts`, die Browser-Tests bleiben also auch bei kaputtem Login grün.
