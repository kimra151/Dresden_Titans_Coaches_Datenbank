# 0003 – Top-bewertete Community-Plugins aufnehmen

Status: angenommen (ersetzt die Ablehnung von Caveman in 0002)
Datum: 2026-12-12

## Kontext
0002 hatte populäre Community-Plugins zu streng ausgeschlossen. Neu geprüft nach GitHub-Sternen (Stand 12/2026) und veröffentlichten Messungen.

## Entscheidung
Aufgenommen:
- **superpowers** (~335k Sterne, im offiziellen Marketplace): fester Ablauf Brainstorming → Plan → TDD → Review. Kostet bei großen Aufgaben mehr pro Lauf, spart Nacharbeit. Kleine Änderungen klärt es im Chat.
- **caveman** (~126k): knappe Prosa. JetBrains-A/B-Test (86 Aufgaben): keine messbare Qualitätsänderung. Code, Befehle, Fehlermeldungen bleiben unverändert; Sicherheitswarnungen in ganzen Sätzen. Ersetzt den eigenen Antwortstil-Block.
- **ponytail** (~207k): einfachste funktionierende Lösung, kürzt nie Validierung, Fehlerbehandlung oder Sicherheit. Eigener Benchmark: −45 % Output-Tokens, −26 % Kosten.
Caveman und ponytail kommen aus `claude-community` (von Anthropic geprüft, auf Commit gepinnt) statt direkt aus den Autoren-Repos.

Nicht aufgenommen:
- **mattpocock-skills** komplett: überschneidet sich stark mit superpowers (TDD, Review, Spec). Nur `grill-me` optional.
- **andrej-karpathy-skills**: Regeln decken sich mit superpowers + ponytail.
- **claude-mem / mem0**: Claude Code hat eingebaute Auto-Memory; dazu handoff + STATUS.md. Zusätzliche Erinnerungen injizieren Kontext in jede Sitzung.
- **ECC**: sehr großes Bündel, hohe Kontextkosten, keine öffentlichen Benchmarks.
- **context-mode**: dieselbe Aufgabe wie kompactor.

## Folgen
- Mehrere „immer aktive“ Prompts (superpowers-Bootstrap, caveman, ponytail, kompactor-Antwortregeln). Bei widersprüchlichem Verhalten einzeln abschalten (`/caveman off`, `/ponytail off`, `/kompactor stop`) und mit /usage vergleichen.

## Wann neu bewerten
Nach 2 Wochen: Wenn superpowers kleine Aufgaben spürbar bremst, nur einzelne Skills nutzen (brainstorming, systematic-debugging).
