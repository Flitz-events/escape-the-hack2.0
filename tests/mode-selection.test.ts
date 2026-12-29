import assert from "node:assert/strict";
import test from "node:test";
import { SESSION_MAIN_MODES, MODE_COMPARISON, awarenessLevel, effectiveHintPenalty, mainMode, selectAwarenessLevel, selectMainMode, sessionModeLabel, PILOT_MODE_PRESET } from "../lib/game/mode-selection";
test("three primary modes, four persisted values stay compatible", () => {
  assert.deepEqual(SESSION_MAIN_MODES, ["escape", "awareness", "nis2"]);
  assert.equal(mainMode("eenvoudig"), "awareness");
  assert.equal(mainMode("awareness"), "awareness");
  assert.equal(mainMode("escape"), "escape");
  assert.equal(mainMode("nis2"), "nis2");
});
test("awareness difficulty round trip and switching", () => {
  assert.equal(selectMainMode("escape", "awareness"), "awareness");
  assert.equal(selectMainMode("eenvoudig", "awareness"), "eenvoudig");
  assert.equal(selectMainMode("eenvoudig", "nis2"), "nis2");
  assert.equal(selectMainMode("eenvoudig", "escape"), "escape");
  assert.equal(awarenessLevel(selectAwarenessLevel("eenvoudig")), "eenvoudig");
  assert.equal(awarenessLevel(selectAwarenessLevel("standaard")), "standaard");
  assert.equal(selectAwarenessLevel("standaard"), "awareness");
});
test("easy keeps free hints even with old penalty state; pilot uses easy at 60 minutes", () => {
  assert.equal(effectiveHintPenalty("eenvoudig", true), false);
  assert.equal(effectiveHintPenalty("awareness", true), true);
  assert.equal(effectiveHintPenalty("escape", false), false);
  assert.deepEqual(PILOT_MODE_PRESET, { mode: "eenvoudig", duration: 60, hintPenalty: false });
});
test("session labels show the selected awareness level", () => {
  assert.equal(sessionModeLabel("eenvoudig"), "Cyber Awareness · Eenvoudig");
  assert.equal(sessionModeLabel("awareness"), "Cyber Awareness · Standaard");
  assert.equal(sessionModeLabel("nis2"), "NIS2 Training Experience");
});

test("comparison covers all three primary modes and the actual training differences", () => {
  for (const row of MODE_COMPARISON) {
    assert.deepEqual(Object.keys(row.values), [...SESSION_MAIN_MODES]);
    assert.ok(Object.values(row.values).every(Boolean));
  }
  const game = MODE_COMPARISON.find(row => row.label === "In het spel")!;
  assert.match(game.values.awareness, /3 trainingskeuzes/);
  assert.match(game.values.nis2, /eindevaluatie/);
  assert.doesNotMatch(game.values.escape, /trainingskeuzes|eindevaluatie/);
});
