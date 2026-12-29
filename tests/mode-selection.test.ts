import assert from "node:assert/strict";
import test from "node:test";
import { SESSION_MAIN_MODES, MODE_COMPARISON, MODE_EXPLANATION, awarenessLevel, effectiveHintPenalty, mainMode, selectAwarenessLevel, selectMainMode, sessionModeLabel, PILOT_MODE_PRESET } from "../lib/game/mode-selection";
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

test("comparison covers eight actual feature differences across the three modes", () => {
  assert.deepEqual(MODE_COMPARISON.map(row => row.label), [
    "Zes hoofdmissies", "Filmische proloog", "Kennismeting vooraf",
    "Drie extra trainingskeuzes tijdens het spel", "Kennismeting achteraf",
    "Trainingsrapport", "Extra eindevaluatie", "NIS2-gerichte nabespreking",
  ]);
  assert.deepEqual(MODE_COMPARISON.map(row => SESSION_MAIN_MODES.map(mode => row.values[mode])), [
    [true, true, true], [false, true, true], [false, true, true],
    [false, true, true], [false, true, true], [false, true, true],
    [false, false, true], [false, false, true],
  ]);
});
test("mode explanations distinguish goals, training and suggested planning times", () => {
  assert.deepEqual(Object.keys(MODE_EXPLANATION), [...SESSION_MAIN_MODES]);
  assert.match(MODE_EXPLANATION.escape.description, /Geen extra trainingsvragen/);
  assert.match(MODE_EXPLANATION.awareness.description, /drie extra keuzes/);
  assert.match(MODE_EXPLANATION.nis2.description, /extra eindevaluatie/);
  assert.match(MODE_EXPLANATION.nis2.duration, /75 minuten inclusief nabespreking/);
});
