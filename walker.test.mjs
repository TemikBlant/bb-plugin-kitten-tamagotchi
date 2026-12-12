import assert from "node:assert/strict";
import test from "node:test";
import { partyLanes, crossingPose, laneFromBounds, nearestFinding, nextLanding, nextPanel, cursorGesture, stepToward } from "./walker.ts";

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

test("the kitten stays at its finding until dismissal or a pane change", () => {
  const pane = {};
  const source = { left: 100, right: 200, y: 180, pane };
  const closer = { ...source, finding: {} };
  const marked = { ...source, y: 220, finding: {} };
  assert.equal(nearestFinding([closer, marked], 150, 180, source, marked.finding), marked);
  assert.equal(nearestFinding([closer], 150, 180, source, marked.finding), closer);
  assert.equal(nearestFinding([closer, { ...marked, pane: {} }], 150, 180, source, marked.finding), closer);
});

test("text that is narrow or scrolled past the visible pane is not a platform", () => {
  const text = { left: 300, top: 180, right: 500, bottom: 220 };
  assert.equal(laneFromBounds({ ...text, right: 370 }, viewport), undefined);
  assert.equal(laneFromBounds({ ...text, top: 70 }, viewport), undefined);
  assert.equal(laneFromBounds({ ...text, top: 500 }, viewport), undefined);
});

test("the cat springs onto the next line, inside its edge and in its own pane", () => {
  const source = { left: 150, right: 390, y: 240 };
  const nearby = { left: 420, right: 530, y: 194 };
  const acrossPane = { ...nearby, left: 360, pane: {} };
  const landing = nextLanding([source, nearby, acrossPane], source, 390);
  assert.equal(landing.lane, nearby);
  assert.ok(landing.x > nearby.left && landing.x <= nearby.right);
  assert.equal(nextLanding([acrossPane], source, 390), undefined);
});

test("otters can resurface on a distant line; a lone long line gives both pets room for a trick", () => {
  const source = { left: 100, right: 400, y: 360 };
  const distant = { left: 415, right: 560, y: 110 };
  assert.equal(nextLanding([source, distant], source, source.right, undefined, "otter").lane, distant);
  for (const kind of ["cat", "otter"]) {
    const landing = nextLanding([source], source, source.right, undefined, kind);
    assert.equal(landing.lane, source);
    assert.ok(landing.x > source.left && landing.x < source.right);
  }
  assert.equal(nextLanding([source, distant], source, source.right).lane, source);
  const narrow = { ...source, right: 136 };
  assert.equal(nextLanding([narrow], narrow, narrow.right, undefined, "otter"), undefined);
});

test("an otter only changes position while the sprite is underwater", () => {
  const move = { fromX: 100, fromY: 210, x: 275, lane: { left: 210, right: 330, y: 115 } };
  const from = { x: 100, y: 210 };
  const to = { x: 275, y: 115 };
  const at = (elapsed) => crossingPose("otter", { ...move, elapsed });
  assert.deepEqual(at(0), { ...from, motion: "dive" });
  assert.deepEqual(at(300), { ...from, motion: "submerged" });
  assert.deepEqual(at(400), { ...to, motion: "submerged" });
  assert.deepEqual(at(460), { ...to, motion: "emerge" });
  assert.deepEqual(at(780), to);
});

test("a cat gathers itself, arcs above the line and lands on the chosen spot", () => {
  const lane = { left: 190, right: 320, y: 170, ceiling: 146 };
  const move = { fromX: 100, fromY: 170, x: 250, lane };
  const at = (elapsed) => crossingPose("cat", { ...move, elapsed });
  assert.deepEqual(at(120), { x: 100, y: 170, motion: "crouch" });
  const air = at(340);
  assert.equal(air.motion, "leap");
  assert.ok(air.x > move.fromX && air.x < move.x);
  assert.ok(air.y < lane.y && air.y >= lane.ceiling);
  assert.deepEqual(at(550), { x: 250, y: 170, motion: "land" });
  assert.deepEqual(at(900), { x: 250, y: 170 });
});

test("a trip between panels visits the unvisited sidebar before returning to a familiar one", () => {
  const centre = { left: 380, right: 760, y: 240, pane: {} };
  const nav = { left: 60, right: 230, y: 250, pane: {}, surface: "chrome" };
  const tools = { left: 980, right: 1180, y: 180, pane: {}, surface: "chrome" };
  const localHeader = { ...centre, surface: "chrome" };
  const panes = [centre, nav, tools, localHeader];
  const visits = new Map([[centre.pane, 50]]);
  assert.equal(nextPanel(panes, centre, 390, visits), nav);
  visits.set(nav.pane, 100);
  assert.equal(nextPanel(panes, nav, 200, visits), tools);
  visits.set(tools.pane, 150);
  assert.equal(nextPanel(panes, tools, 1020, visits).pane, centre.pane);
});

test("a pet on the sidebar can find and keep a review target in the centre", () => {
  const nav = { left: 60, right: 230, y: 120, pane: {}, surface: "chrome" };
  const a = { left: 390, right: 800, y: 220, pane: {}, finding: {} };
  const b = { ...a, y: 430, finding: {} };
  assert.equal(nearestFinding([nav, a, b], 130, 120, nav), a);
  assert.equal(nearestFinding([nav, a, b], 130, 120, nav, b.finding), b);
});

test("the observer distinguishes a slow stroke on the back from a belly tickle", () => {
  const stroke = [[0, 0], [8, 95], [16, 200], [25, 300]];
  const wiggle = [[0, 0], [16, 72], [3, 134], [20, 214]];
  assert.equal(gestureFor("back", stroke), "stroke");
  assert.equal(gestureFor("belly", stroke), undefined);
  assert.equal(gestureFor("belly", wiggle), "tickle");
  assert.equal(gestureFor("back", wiggle), undefined);
});

test("waking a dozing otter takes a deliberate nearby wiggle", () => {
  const pass = [[0, 0], [16, 90], [33, 180], [55, 270]];
  const lightWiggle = [[0, 0], [10, 87], [2, 173], [11, 258]];
  assert.equal(gestureFor("sleep", pass), undefined);
  assert.equal(gestureFor("sleep", lightWiggle), "stretch");
  assert.equal(gestureFor("sleep", [[0, 0], [14, 35], [0, 70], [15, 105]]), undefined);
  assert.equal(gestureFor("sleep", [[0, 0], [14, 350], [0, 690], [15, 1000]]), undefined);
});

function gestureFor(area, samples) {
  let trail;
  for (const [x, time] of samples) {
    const result = cursorGesture(trail, { x, y: 0, time }, area);
    if (result.reaction) return result.reaction;
    trail = result.trail;
  }
}

test("owls glide between distant shelves and rabbits clear higher obstacles", () => {
  const source = { left: 80, right: 200, y: 430 };
  const lane = { ...source, y: 130, ceiling: 110 };
  assert.equal(nextLanding([lane], source, 100, undefined, "owl").lane, lane);
  assert.equal(nextLanding([lane], source, 100, undefined, "rabbit"), undefined);
  const move = { fromX: 100, fromY: 430, lane, x: 100, elapsed: 810 };
  assert.equal(crossingPose("owl", move).motion, "leap");
  assert.deepEqual(crossingPose("owl", { ...move, elapsed: 1200 }), { x: 100, y: 130 });
  const hop = { ...move, lane: source, x: 190, elapsed: 320 };
  assert.ok(crossingPose("rabbit", hop).y < crossingPose("cat", hop).y);
});

test("companions share shelves but leave the composer and review to the main pet", () => {
  const ordinary = Array.from({ length: 6 }, (_, index) => ({ y: index * 60 }));
  const composer = { block: { matches: selector => selector === "[data-app-composer]" } };
  const finding = { finding: {} };
  const lanes = [composer, ...ordinary, finding];
  assert.deepEqual(partyLanes(lanes, 0, 3), [composer, ordinary[0], ordinary[3], finding]);
  assert.deepEqual(partyLanes(lanes, 1, 3), [ordinary[1], ordinary[4]]);
  assert.deepEqual(partyLanes(lanes, 2, 3), [ordinary[2], ordinary[5]]);
  assert.deepEqual(partyLanes(lanes, 0, 1), lanes);
});
