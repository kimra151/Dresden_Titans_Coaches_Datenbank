#!/usr/bin/env node
// PreToolUse-Hook (Bash): kürzt die Ausgabe von Testläufen auf die letzten 80 Zeilen.
// Vorbild: offizielles Beispiel in der Claude-Code-Doku ("Offload processing to hooks").
// Der Exit-Code des Tests bleibt erhalten (pipefail in einer Subshell).
// Greift nur bei einfachen Testbefehlen ohne Shell-Sonderzeichen; alles andere bleibt unverändert.

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.stdout.write("{}"); return; }
  const cmd = input?.tool_input?.command ?? "";
  const pattern = /^(pnpm (run )?(test|test:e2e|type-check|lint)|pnpm exec tsx --test|pnpm exec tsc|bash \.claude\/scripts\/check\.sh)( [^;&|<>`$#\\\n]*)?$/;
  if (!pattern.test(cmd.trim())) { process.stdout.write("{}"); return; }
  const command = `( set -o pipefail; ${cmd.trim()} 2>&1 | tail -n 80 )`;
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", updatedInput: { ...input.tool_input, command } },
  }));
});
