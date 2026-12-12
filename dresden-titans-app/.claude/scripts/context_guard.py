#!/usr/bin/env python3
"""Kontext-Wächter für Claude Code. Drei Modi:

  statusline  Zeigt die Kontextfüllung farbig an und merkt sich den Wert pro Sitzung.
  prompt      UserPromptSubmit-Hook: ab CTX_WARN % (Standard 70) bzw. CTX_CRIT % (85)
              bekommt Claude einmalig die Anweisung, den Stand per handoff zu sichern
              und dir /clear zu empfehlen.
  session     SessionStart-Hook: lädt docs/STATUS.md in jede neue Sitzung
              (Start, nach /clear, nach Kompaktierung).

Die Prozentzahl bezieht sich auf das Auto-Compact-Fenster: 100 % = Claude Code kompaktiert.
"""
import json
import os
import sys
import tempfile
from pathlib import Path

WARN = int(os.environ.get("CTX_WARN", "70"))
CRIT = int(os.environ.get("CTX_CRIT", "85"))
STATE = Path(tempfile.gettempdir()) / "claude-context-guard"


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
    sid = data.get("session_id", "unknown")
    model = (data.get("model") or {}).get("display_name", "")
    if pct is None:
        print(f"{model} · Kontext –")
        return
    pct = int(float(pct))
    state_file(sid, "pct").write_text(str(pct))
    filled = min(10, pct // 10)
    bar = "▓" * filled + "░" * (10 - filled)
    if pct >= CRIT:
        color, hint = "\033[31m", "  ⚠ jetzt /handoff + /clear"
    elif pct >= WARN:
        color, hint = "\033[33m", "  → bald /handoff + /clear"
    else:
        color, hint = "\033[32m", ""
    print(f"{model} · {color}{bar} {pct}%\033[0m{hint}")


def prompt(data):
    sid = data.get("session_id", "unknown")
    try:
        pct = int(state_file(sid, "pct").read_text())
    except Exception:
        return
    level = "crit" if pct >= CRIT else "warn" if pct >= WARN else None
    if not level:
        return
    flag = state_file(sid, f"told-{level}")
    if flag.exists():
        return
    flag.write_text("1")
    if level == "crit":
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
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "UserPromptSubmit", "additionalContext": msg}}))


def session(data):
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
        {"statusline": statusline, "prompt": prompt, "session": session}[mode](data)
    except KeyError:
        print(f"unbekannter Modus: {mode}", file=sys.stderr)
    except Exception as e:  # Ein Fehler im Wächter darf nie die Sitzung blockieren
        print(f"context_guard: {e}", file=sys.stderr)
    sys.exit(0)
