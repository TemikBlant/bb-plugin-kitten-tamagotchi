import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { antics } from "./antics.ts";
import { act, coats, speciesOf, initialKitten, settle, treasures, treasureIds } from "./game.ts";
import { rpcContract } from "./server.ts";

const hour = 3_600_000;

for (const coat of ["black-white", "otter"]) {
  test(`switching to ${coat} preserves the name, progress and sleep`, () => {
    const ginger = { ...initialKitten(0), name: "Мила", fullness: 27, mood: 45, energy: 16, sleeping: true, collection: ["keycap"] };
    const changed = act(ginger, { kind: "change-coat", coat }, 0);
    assert.ok(changed.reaction);
    assert.deepEqual({ ...changed, reaction: "" }, { ...ginger, coat });
    const restored = act(changed, { kind: "change-coat", coat: "ginger" }, 0);
    assert.deepEqual({ ...restored, reaction: "" }, ginger);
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

test("legacy saves keep their pet, sleep and stats when the collection is added", () => {
  const saved = { name: "Бублик", coat: "otter", fullness: 53, mood: 12, energy: 44, sleeping: true, updatedAt: 123 };
  assert.deepEqual(rpcContract.get.output.parse(saved), { ...saved, collection: [], reaction: "" });
  const { coat, ...firstVersion } = saved;
  assert.equal(rpcContract.get.output.parse(firstVersion).coat, "ginger");
});

test("each dig turns up a new keepsake, even without energy; a full pot stays complete", () => {
  let pet = { ...initialKitten(0), energy: 0 };
  const dig = rpcContract.care.input.parse({ kind: "dig" });
  for (let count = 0; count < treasureIds.length; count++) {
    const next = rpcContract.care.output.parse(act(pet, dig, 0));
    const latest = next.collection.at(-1);
    assert.deepEqual(next.collection, [...pet.collection, latest]);
    assert.ok(!pet.collection.includes(latest));
    assert.ok(next.reaction.includes(treasures[latest].name));
    pet = next;
  }
  const full = act(pet, dig, 0);
  assert.deepEqual(full.collection, pet.collection);
  assert.notEqual(full.reaction, pet.reaction);
  assert.deepEqual(settle(full, 100 * hour).collection, pet.collection);
  assert.throws(() => act({ ...full, sleeping: true }, dig, 0), /спит/);
});

test("cats and otters answer care in their own voices", () => {
  const cat = initialKitten(0);
  const otter = { ...cat, coat: "otter" };
  for (const action of ["feed", "play", "pet", "sleep", "wake", "rename"]) {
    const input = action === "rename" ? { kind: action, name: "Бублик" } : { kind: action };
    const reply = act(cat, input, 0).reaction;
    const otherReply = act(otter, input, 0).reaction;
    assert.ok(reply && otherReply);
    assert.notEqual(reply, otherReply);
    if (["feed", "play", "pet"].includes(action)) {
      assert.notEqual(act({ ...cat, reaction: reply }, input, 0).reaction, reply);
      assert.notEqual(act({ ...otter, reaction: otherReply }, input, 0).reaction, otherReply);
    }
  }
});

test("dug-up treasures become toys with the usual play cost and a different story for each pet", () => {
  const cat = { ...initialKitten(0), collection: ["keycap", "spring"] };
  const action = rpcContract.care.input.parse({ kind: "play-with-treasure", treasure: "keycap" });
  const result = rpcContract.care.output.parse(act(cat, action, 0));
  const ordinary = act(cat, { kind: "play" }, 0);
  assert.deepEqual({ ...result, reaction: "" }, { ...ordinary, reaction: "" });
  assert.match(result.reaction, /Esc/);
  assert.notEqual(act({ ...cat, coat: "otter" }, action, 0).reaction, result.reaction);
  assert.match(act(cat, { ...action, treasure: "spring" }, 0).reaction, /Пружинка/);
  assert.throws(() => act(cat, { ...action, treasure: "pebble" }, 0), /найди/);
  assert.throws(() => act({ ...cat, sleeping: true }, action, 0), /спит/);
  assert.throws(() => act({ ...cat, energy: 14 }, action, 0), /устал/);
});

test("finishing the windowsill game counts as play and gives the right reply for each species", () => {
  const cat = initialKitten(0);
  const otter = { ...cat, coat: "otter" };
  const action = rpcContract.care.input.parse({ kind: "finish-window-game" });
  for (const [pet, reply] of [[cat, /зайчика/], [otter, /пузырька/]]) {
    const ordinary = act(pet, { kind: "play" }, 0);
    const result = act(pet, action, 0);
    assert.deepEqual({ ...result, reaction: "" }, { ...ordinary, reaction: "" });
    assert.match(result.reaction, reply);
  }
  assert.throws(() => act({ ...otter, sleeping: true }, action, 0), /спит/);
  assert.throws(() => act({ ...cat, energy: 14 }, action, 0), /устал/);
});

test("forest pets use the same save and have an individual windowsill game", () => {
  const cat = { ...initialKitten(0), name: "Плющ", collection: ["keycap"] };
  for (const [coat, expected] of [["red-panda", /листика/], ["frog", /мошки/], ["owl", /звезды/], ["hedgehog", /яблока/], ["rabbit", /морковки/]]) {
    const change = rpcContract.care.input.parse({ kind: "change-coat", coat });
    const newPet = rpcContract.get.output.parse(act(cat, change, 0));
    assert.deepEqual({ ...newPet, reaction: "" }, { ...cat, coat });
    const played = act(newPet, { kind: "finish-window-game" }, 0);
    assert.match(played.reaction, expected);
    assert.equal(played.energy, newPet.energy - 15);
  }
});

test("a hidden snack is a small treat even when tired, but never during sleep", () => {
  const pet = { ...initialKitten(0), energy: 0, mood: 98 };
  const action = rpcContract.care.input.parse({ kind: "find-snack" });
  const result = act(pet, action, 0);
  assert.deepEqual([result.fullness, result.mood, result.energy], [90, 100, 0]);
  assert.throws(() => act({ ...pet, sleeping: true }, action, 0), /спит/);
});

test("every species gets six animated tricks and distinct replies", () => {
  const styles = readFileSync(new URL("./walker.css", import.meta.url), "utf8");
  const motions = new Set();
  const lines = new Set();
  for (const kind of new Set(coats.map(speciesOf))) {
    assert.equal(antics[kind].length, 6, kind);
    for (const { prop, motion, line } of antics[kind]) {
      assert.ok(prop.trim() && line.trim(), kind);
      assert.ok(!motions.has(motion), motion);
      assert.ok(!lines.has(line), line);
      motions.add(motion);
      lines.add(line);
      assert.ok(styles.includes(`[data-motion-name="${motion}"] { --act: pet-${motion};`), motion);
      assert.ok(styles.includes(`@keyframes pet-${motion} {`), motion);
    }
  }
});
