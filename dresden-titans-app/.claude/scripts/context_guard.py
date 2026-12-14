#!/usr/bin/env python3
"""Kontext-Wächter für Claude Code. Vier Modi:

  statusline  Zeigt die Kontextfüllung farbig an (nur im Terminal, die Desktop-App hat keine Statuszeile).
  prompt      UserPromptSubmit-Hook: ab CTX_WARN % (Standard 70) bzw. CTX_CRIT % (85)
              bekommt Claude die Anweisung, den Stand per handoff zu sichern und dir /clear
              zu empfehlen, je Stufe einmal pro Sitzungsstart oder Kompaktierung.
  tool        PostToolUse-Hook: dieselbe Prüfung nach jedem Werkzeugaufruf, also auch mitten in einem
              langen Auftrag. Lässt Claude sichern und weiterarbeiten. Gleiche Merker wie `prompt`.
  session     SessionStart-Hook: lädt docs/STATUS.md in jede neue Sitzung
              (Start, nach /clear, nach Kompaktierung).

`prompt` und `tool` rechnen aus dem Sitzungsprotokoll, 100 % = Claude Code kompaktiert.
"""
import json
import os
import sys
import tempfile
from pathlib import Path


def percent(name, default):
    value = os.environ.get(name, "")
    return int(value) if value.isdecimal() else default


WARN = percent("CTX_WARN", 70)
CRIT = percent("CTX_CRIT", 85)
STATE = Path(tempfile.gettempdir()) / "claude-context-guard"
SETTINGS = Path.home() / ".claude" / "settings.json"
# Claude Code kompaktiert so viele Tokens vor dem Ende des Fensters. Gemessen am 14.12.2026:
# bei autoCompactWindow 200000 mit 166730 bis 177046 Tokens.
RESERVE = 33_000


def read_input():
    try:
        return json.load(sys.stdin)
    except Exception:
        return {}


def state_file(sid, name):
    STATE.mkdir(exist_ok=True)
    safe = "".join(c for c in str(sid) if c.isalnum() or c in "-_") or "unknown"
    return STATE / f"{safe}.{name}"


def project_dir(data):
    return Path(
        os.environ.get("CLAUDE_PROJECT_DIR")
        or (data.get("workspace") or {}).get("project_dir")
        or data.get("cwd")
        or "."
    )


def statusline(data):
    ctx = data.get("context_window") or {}
    pct = ctx.get("used_percentage")
    model = (data.get("model") or {}).get("display_name", "")
    if pct is None:
        print(f"{model} · Kontext –")
        return
    pct = int(float(pct))
    filled = min(10, pct // 10)
    bar = "▓" * filled + "░" * (10 - filled)
    if pct >= CRIT:
        color, hint = "\033[31m", "  ⚠ jetzt /handoff + /clear"
    elif pct >= WARN:
        color, hint = "\033[33m", "  → bald /handoff + /clear"
    else:
        color, hint = "\033[32m", ""
    print(f"{model} · {color}{bar} {pct}%\033[0m{hint}")


def compact_limit(model):
    """Tokens, bei denen Claude Code kompaktiert. Ohne Einstellung gilt ein Fenster von 200000."""
    try:
        settings = json.loads(SETTINGS.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        settings = {}
    per_model = (settings.get("modelSettings") or {}).get(model) or {}
    window = per_model.get("autoCompactWindow") or settings.get("autoCompactWindow") or 200_000
    return window - RESERVE


def used_percent(transcript):
    """Füllung laut letzter Antwort im Sitzungsprotokoll, None direkt nach einer Kompaktierung."""
    for line in reversed(Path(transcript).read_bytes().splitlines()):
        try:
            entry = json.loads(line)
        except ValueError:  # letzte Zeile wird gerade geschrieben
            continue
        if entry.get("subtype") == "compact_boundary":
            return None
        if entry.get("type") != "assistant" or entry.get("isSidechain"):
            continue
        message = entry.get("message") or {}
        usage = message.get("usage") or {}
        used = sum(
            usage.get(k) or 0
            for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")
        )
        if used:  # Meldungen der App selbst stehen mit 0 Tokens im Protokoll
            return used * 100 // compact_limit(message.get("model"))
    return None


def warn(data, event):
    # Werkzeugaufrufe eines Subagents tragen agent_id. Er soll nicht die Warnung der Hauptsitzung verbrauchen.
    if data.get("agent_id"):
        return
    sid = data.get("session_id", "unknown")
    pct = used_percent(data["transcript_path"])
    if pct is None:
        return
    level = "crit" if pct >= CRIT else "warn" if pct >= WARN else None
    if not level:
        return
    try:  # Parallele Werkzeugaufrufe: nur der erste legt den Merker an
        state_file(sid, f"told-{level}").touch(exist_ok=False)
    except FileExistsError:
        return
    if event == "PostToolUse":
        when = "JETZT, vor dem nächsten Arbeitsschritt," if level == "crit" else "beim nächsten sinnvollen Zwischenstand"
        msg = (
            f"[Kontext-Wächter] Der Kontext ist zu {pct}% gefüllt, bei 100% wird er kompaktiert. "
            f"Sichere {when} den Stand mit dem Skill `handoff` (docs/STATUS.md) und arbeite danach am "
            "laufenden Auftrag weiter. Empfiehl dem Nutzer erst in deiner Abschlussantwort /clear."
        )
    elif level == "crit":
        msg = (
            f"[Kontext-Wächter] Der Kontext ist zu {pct}% gefüllt, Kompaktierung steht kurz bevor. "
            "Beantworte die aktuelle Anfrage nur, wenn sie klein ist. Führe danach SOFORT den Skill "
            "`handoff` aus (docs/STATUS.md aktualisieren) und sage dem Nutzer in einem Satz: "
            "„Stand gesichert – bitte jetzt /clear eingeben, die neue Sitzung lädt den Überblick automatisch.“"
        )
    else:
        msg = (
            f"[Kontext-Wächter] Der Kontext ist zu {pct}% gefüllt. Erledige die aktuelle Anfrage. "
            "Wenn danach ein sinnvoller Zwischenstand erreicht ist, führe den Skill `handoff` aus und "
            "empfiehl dem Nutzer in einem Satz /clear. Beginne keine neue große Teilaufgabe mehr."
        )
    print(json.dumps({"hookSpecificOutput": {"hookEventName": event, "additionalContext": msg}}))


def prompt(data):
    warn(data, "UserPromptSubmit")


def tool(data):
    warn(data, "PostToolUse")


def session(data):
    # Nach einer Kompaktierung ist wieder Platz, dann darf der Wächter erneut warnen
    for level in ("warn", "crit"):
        state_file(data.get("session_id", "unknown"), f"told-{level}").unlink(missing_ok=True)
    status = project_dir(data) / "docs" / "STATUS.md"
    if not status.exists():
        return
    text = status.read_text(encoding="utf-8").strip()
    if not text:
        return
    source = data.get("source", "")
    ctx = (
        f"Projektstand aus docs/STATUS.md (Sitzungsbeginn: {source or 'start'}). "
        "Nutze ihn als Ausgangspunkt; frage nach, falls er der Aufgabe widerspricht.\n\n" + text
    )
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": ctx}}))


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    data = read_input()
    try:
        modes = {"statusline": statusline, "prompt": prompt, "tool": tool, "session": session}
        if mode not in modes:
            raise ValueError(f"unbekannter Modus: {mode}")
        modes[mode](data)
    except Exception as e:  # Ein Fehler im Wächter darf nie die Sitzung blockieren
        print(f"context_guard: {e}", file=sys.stderr)
    sys.exit(0)
