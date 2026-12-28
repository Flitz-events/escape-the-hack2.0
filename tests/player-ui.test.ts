import test from "node:test";
import assert from "node:assert/strict";
import { clockTone, missionIndicators, readingSize } from "../lib/game/player-ui";

test("every mission has one distinct current marker and correct completed markers", () => {
  for (let mission = 1; mission <= 6; mission++) {
    const indicators = missionIndicators(mission - 1, mission);
    assert.deepEqual(indicators.map(item => item.id), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(indicators.filter(item => item.state === "current").map(item => item.id), [mission]);
    assert.equal(indicators.filter(item => item.state === "done").length, mission - 1);
    assert.equal(indicators.filter(item => item.state === "next").length, 6 - mission);
  }
  assert.ok(missionIndicators(6, 6).every(item => item.state === "done"));
});

test("timer color follows the existing two warning thresholds", () => {
  assert.equal(clockTone(600), "normal");
  assert.equal(clockTone(599), "warn");
  assert.equal(clockTone(120), "warn");
  assert.equal(clockTone(119), "late");
  assert.equal(clockTone(0), "late");
});

test("reading size defaults safely and stores only supported choices", () => {
  assert.equal(readingSize(null), "normal");
  assert.equal(readingSize("normal"), "normal");
  assert.equal(readingSize("large"), "large");
  assert.equal(readingSize("unsupported"), "normal");
});
