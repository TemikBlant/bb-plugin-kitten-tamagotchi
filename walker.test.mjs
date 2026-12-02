import assert from "node:assert/strict";
import test from "node:test";
import { laneFromBounds, nearestFinding, nextLanding, stepToward } from "./walker.ts";

const viewport = { left: 100, top: 60, right: 620, bottom: 480 };

test("the kitten stops exactly at its target instead of overshooting and flipping", () => {
  for (const start of [96, 104]) {
    let x = start;
    for (let frame = 0; frame < 8; frame++) x = stepToward(x, 100, 1.3);
    assert.equal(x, 100);
    assert.equal(stepToward(x, 100, 1.3), 100);
  }
});

test("landing bounds keep the sprite inside both the block and the pane", () => {
  assert.deepEqual(laneFromBounds({ left: 70, top: 160, right: 700, bottom: 190 }, viewport), { left: 138, right: 582, y: 158 });
});

test("the kitten targets the closest active finding in its pane", () => {
  const pane = {};
  const source = { left: 100, right: 200, y: 200, pane };
  const near = { ...source, y: 180, finding: {} };
  const far = { ...source, y: 80, finding: {} };
  assert.equal(nearestFinding([source, { ...near, pane: {} }, far, near], 150, 200, source), near);
  assert.equal(nearestFinding([source, { ...near, pane: {} }, far], 150, 200, source), far);
});

test("text that is narrow or scrolled past the visible pane is not a platform", () => {
  const text = { left: 300, top: 180, right: 500, bottom: 220 };
  assert.equal(laneFromBounds({ ...text, right: 370 }, viewport), undefined);
  assert.equal(laneFromBounds({ ...text, top: 70 }, viewport), undefined);
  assert.equal(laneFromBounds({ ...text, top: 500 }, viewport), undefined);
});

test("jumps prefer a nearby lane and land at its edge, never in the gap", () => {
  const source = { left: 150, right: 390, y: 240 };
  const nearby = { left: 420, right: 530, y: 194 };
  const distant = { left: 130, right: 330, y: 50 };
  assert.deepEqual(nextLanding([source, nearby, distant], source, 390), { lane: nearby, x: 420, score: 83.5 });
  assert.equal(nextLanding([source, distant], source, 390), undefined);
  assert.equal(nextLanding([{ ...nearby, pane: {} }], source, 390), undefined);
});
