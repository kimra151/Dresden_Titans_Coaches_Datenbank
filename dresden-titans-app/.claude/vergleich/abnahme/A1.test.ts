// Beispiel für einen versteckten Abnahmetest (Node-Test-Runner wie in lib/*.test.ts).
// Wird erst NACH dem Agentenlauf in den Worktree kopiert; der Agent sieht ihn nicht.
import { test } from "node:test";
import assert from "node:assert/strict";
// import { parseFilters } from "@/features/drills/filters";

test("A1: Beispiel – durch echte Erwartung ersetzen", () => {
  assert.equal(1 + 1, 2);
});
