import assert from "node:assert/strict";
import test from "node:test";
import { act, initialKitten, settle } from "./game.ts";

const hour = 3_600_000;

for (const coat of ["black-white", "otter"]) {
  test(`switching to ${coat} preserves the name, progress and sleep`, () => {
    const ginger = { ...initialKitten(0), name: "Мила", fullness: 27, mood: 45, energy: 16, sleeping: true };
    const changed = act(ginger, { kind: "change-coat", coat }, 0);
    assert.deepEqual(changed, { ...ginger, coat });
    assert.deepEqual(act(changed, { kind: "change-coat", coat: "ginger" }, 0), ginger);
  });
}

test("while awake, stats decay without falling below zero", () => {
  const start = initialKitten(0);
  assert.equal(settle(start, hour).fullness, 73);
  const later = settle(start, 100 * hour);
  assert.deepEqual([later.fullness, later.mood, later.energy], [0, 0, 0]);
  assert.equal(later.name, start.name);
});

test("sleep restores energy; feeding requires waking up", () => {
  const asleep = act({ ...initialKitten(0), energy: 15 }, { kind: "sleep" }, 0);
  assert.equal(settle(asleep, hour).energy, 90);
  assert.throws(() => act(asleep, { kind: "feed" }, hour), /спит/);
  const awake = act(asleep, { kind: "wake" }, hour);
  assert.equal(act(awake, { kind: "feed" }, hour).fullness, 100);
});

test("play spends energy while petting does not", () => {
  const start = initialKitten(0);
  assert.equal(act(start, { kind: "play" }, 0).energy, 70);
  assert.equal(act(start, { kind: "pet" }, 0).energy, 85);
  assert.throws(() => act({ ...start, energy: 14 }, { kind: "play" }, 0), /устал/);
});
