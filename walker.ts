import { antics } from "./antics.ts";
import type { Species } from "./game.ts";
import { composerShelfSelector, layoutChanged, visibleLanes, type Lane } from "./surfaces.ts";
export { laneFromBounds, type Lane, type Bounds } from "./surfaces.ts";

export function stepToward(x: number, target: number, maxStep: number) {
  return Math.abs(target - x) <= maxStep ? target : x + Math.sign(target - x) * maxStep;
}

export const callPetEvent = "kitten-tamagotchi:call-to-composer";

type Landing = { lane: Lane; x: number };
type Crossing = Landing & { fromX: number; fromY: number; elapsed: number };
type Motion = "crouch" | "leap" | "land" | "dive" | "submerged" | "emerge";

export function nextLanding(lanes: Lane[], source: Lane, x: number, previous?: Lane, kind: Species = "cat"): Landing | undefined {
  const reach = kind === "otter" || kind === "owl" ? 340 : kind === "frog" || kind === "rabbit" ? 235 : 170;
  let best: Landing | undefined;
  let bestScore = Infinity;
  for (const lane of lanes) {
    if (lane === source || lane.pane !== source.pane) continue;
    const height = Math.abs(lane.y - source.y);
    const edge = Math.max(lane.left, Math.min(lane.right, x));
    const gap = Math.abs(edge - x);
    if ((height < 16 && gap < 32) || height > reach || gap > reach) continue;
    const score = height + gap * 1.25 + (lane === previous ? 60 : 0);
    if (score >= bestScore) continue;
    bestScore = score;
    // Целимся чуть вглубь строки, чтобы одинаково широкие строки не давали строго вертикальный прыжок.
    best = { lane, x: stepToward(edge, (lane.left + lane.right) / 2, Math.min(48, (lane.right - lane.left) / 4)) };
  }
  if (best) return best;

  const width = source.right - source.left;
  if (width >= 140 && lanes.includes(source)) {
    const stride = Math.min(kind === "otter" ? 180 : 90, width / 3);
    return { lane: source, x: stepToward(x, (source.left + source.right) / 2, stride) };
  }
}

function flightDuration(kind: Species, distance: number) {
  return kind === "owl" ? Math.min(1400, 520 + distance) : Math.min(1000, 300 + distance * 0.65);
}

export function crossingPose(kind: Species, move: Crossing): { x: number; y: number; motion?: Motion } {
  const elapsed = move.elapsed;
  const from = { x: move.fromX, y: move.fromY };
  const to = { x: move.x, y: move.lane.y };
  if (kind === "otter") {
    if (elapsed < 280) return { ...from, motion: "dive" };
    // Меняем место, когда под строкой уже скрылись и нос, и хвост.
    if (elapsed < 460) return { ...(elapsed < 370 ? from : to), motion: "submerged" };
    if (elapsed < 780) return { ...to, motion: "emerge" };
    return to;
  }

  if (elapsed < 140) return { ...from, motion: "crouch" };
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const flight = flightDuration(kind, distance);
  const progress = (elapsed - 140) / flight;
  if (progress < 1) {
    const headroom = Math.min(from.y, to.y) - (move.lane.ceiling ?? 0);
    const high = kind === "rabbit" || kind === "frog";
    const lift = Math.max(0, Math.min(headroom, high ? 78 : 52, 18 + distance * (high ? 0.23 : 0.14)));
    const arc = kind === "owl" ? Math.sin(Math.PI * progress) ** .75 : 4 * progress * (1 - progress);
    return {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress - lift * arc,
      motion: "leap",
    };
  }
  if (elapsed < 140 + flight + 150) return { ...to, motion: "land" };
  return to;
}

export function nearestFinding(lanes: Lane[], x: number, y: number, source?: Lane, current?: Element): Lane | undefined {
  const findings = lanes.filter((lane) => lane.finding);
  const local = source && !source.surface ? findings.filter((lane) => lane.pane === source.pane) : [];
  const candidates = local.length ? local : findings;
  const existing = current && candidates.find((lane) => lane.finding === current);
  if (existing) return existing;
  const distance = (lane: Lane) => Math.hypot((lane.left + lane.right) / 2 - x, lane.y - y);
  return candidates.reduce<Lane | undefined>((best, lane) => !best || distance(lane) < distance(best) ? lane : best, undefined);
}

// Для дальнего перехода выбираем сначала панель, в которой питомец дольше не был.
export function nextPanel(lanes: Lane[], source: Lane, x: number, visits: ReadonlyMap<Lane["pane"], number>) {
  let best: Lane | undefined;
  let oldest = Infinity;
  let shortest = Infinity;
  for (const candidate of lanes) {
    if (candidate.pane === source.pane || !(candidate.surface || source.surface) || candidate.finding) continue;
    const edge = Math.max(candidate.left, Math.min(candidate.right, x));
    const distance = Math.hypot(edge - x, candidate.y - source.y);
    if (distance < 18) continue;
    const lastVisit = visits.get(candidate.pane) ?? -Infinity;
    if (lastVisit < oldest || (lastVisit === oldest && distance < shortest)) {
      best = candidate;
      oldest = lastVisit;
      shortest = distance;
    }
  }
  return best;
}

const rests = [
  { pose: "sit", duration: 2300 },
  { pose: "hang", duration: 1800 },
  { pose: "doze", duration: 4400 },
] as const;
type RestPose = typeof rests[number]["pose"] | "hello" | "stretch" | "stroke" | "tickle" | "edge-doze";

type PointerSample = { x: number; y: number; time: number };
type GestureArea = "back" | "belly" | "sleep";
type PointerTrail = {
  area: GestureArea;
  start: PointerSample;
  last: PointerSample;
  dx: number;
  dy: number;
  distance: number;
  turns: number;
};

export function cursorGesture(trail: PointerTrail | undefined, point: PointerSample, area: GestureArea) {
  if (!trail || trail.area !== area || point.time - trail.last.time > 220 || point.time - trail.start.time > 950) {
    return { trail: { area, start: point, last: point, dx: 0, dy: 0, distance: 0, turns: 0 } };
  }
  const dx = point.x - trail.last.x;
  const dy = point.y - trail.last.y;
  const step = Math.hypot(dx, dy);
  if (step < 3) return { trail };
  const time = point.time - trail.start.time;
  const distance = trail.distance + step;
  const reversed = dx * trail.dx + dy * trail.dy < -0.5 * step * Math.hypot(trail.dx, trail.dy);
  const turns = trail.turns + Number(reversed);
  const updated = { ...trail, last: point, dx, dy, distance, turns };

  if (area === "sleep" && time >= 200 && turns >= 2 && distance >= 22) return { reaction: "stretch" } as const;
  if (area === "belly" && time <= 680 && turns >= 2 && distance >= 38 && distance / time >= 0.1) {
    return { reaction: "tickle" } as const;
  }
  if (area === "back" && time >= 260 && turns === 0 && distance >= 23 && distance / time <= 0.18 &&
      Math.abs(point.x - trail.start.x) >= 20) return { reaction: "stroke" } as const;
  return { trail: updated };
}

// Все питомцы в одном кадре видят одну раскладку BB.
let measured: { time: number; reduced: boolean; lanes: Lane[]; elements: Set<Element> } | undefined;

function measure(time: number, reduced: boolean) {
  if (!measured || measured.time !== time || measured.reduced !== reduced) {
    const elements = new Set<Element>();
    measured = { time, reduced, lanes: visibleLanes(reduced, elements), elements };
  }
  return measured;
}

export function partyLanes(lanes: Lane[], index: number, count: number) {
  if (count === 1) return lanes.slice();
  let shelf = 0;
  return lanes.filter(lane => {
    if (lane.finding || lane.block?.matches(composerShelfSelector)) return index === 0;
    return shelf++ % count === index;
  });
}

export function walk(wrapper: HTMLDivElement, trace: SVGSVGElement, kind: Species, showAntic: (slot: number) => void, sleeping = false, index = 0, count = 1): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let lanes: Lane[] = [];
  let lane: Lane | undefined;
  let previous: Lane | undefined;
  // При смене внешности или явном сне новый спрайт остаётся на прежней полке.
  let x = parseFloat(wrapper.style.getPropertyValue("--kitten-x")) + 38 || innerWidth * (index + 1) / (count + 1);
  let y = parseFloat(wrapper.style.getPropertyValue("--kitten-y")) + 43 || innerHeight * 0.6;
  let direction = index % 2 ? -1 : 1;
  let crossing: Crossing | undefined;
  let nextTrickAt = 0;
  let frame = 0;
  let lastFrame = 0;
  let measureAt = 0;
  let dirty = true;
  let observed = new Set<Element>();
  const sizes = new ResizeObserver(refresh);
  let destination: Lane | undefined;
  let parked = false;
  let panelTarget: Lane | undefined;
  let callPending = false;
  let calledBy: Element | null = null;
  let callTarget: Lane | undefined;
  let traceAnimation: Animation | undefined;
  let nextPanelAt = 0;
  const visits = new Map<Lane["pane"], number>();
  let rest: RestPose | undefined;
  let restTimer: number | undefined;
  let restIndex = 0;
  let showNext = true;
  let trick = index % antics[kind].length;
  let nextRestAt = 0;
  let nextHelloAt = 0;
  let cueTimer: number | undefined;
  let nextGestureAt = 0;
  let pointerTrail: PointerTrail | undefined;
  let goingToNap = false;
  let corner: Lane | undefined;

  function columns() {
    return Math.max(1, Math.floor((innerWidth - 16) / 82));
  }

  function napCorner(): Lane {
    const edge = innerWidth - 57 - (index % columns()) * 82;
    return { left: edge, right: edge, y: Math.max(44, innerHeight - 80 - Math.floor(index / columns()) * 72),
      block: wrapper, pane: wrapper, ceiling: 44, surface: "window" };
  }

  function endRest() {
    window.clearTimeout(restTimer);
    restTimer = undefined;
    rest = undefined;
    delete wrapper.dataset.rest;
    delete wrapper.dataset.antic;
  }

  function beginRest(pose: RestPose, duration: number) {
    rest = pose;
    wrapper.dataset.rest = pose;
    restTimer = window.setTimeout(() => {
      endRest();
      if ((pose === "doze" || pose === "edge-doze") && !document.hidden && !reduced.matches) beginRest("stretch", 850);
      refresh();
    }, duration);
  }

  function pointerMoved(event: PointerEvent) {
    if (sleeping || document.hidden || event.buttons ||
        (event.pointerType !== "mouse" && event.pointerType !== "pen")) {
      pointerTrail = undefined;
      return;
    }
    const now = performance.now();
    const fixed = !lane || reduced.matches ? wrapper.getBoundingClientRect() : undefined;
    const dx = event.clientX - (fixed ? fixed.left + fixed.width / 2 : x);
    const dy = event.clientY - (fixed ? fixed.top + 43 : y);
    const napping = rest === "doze" || rest === "edge-doze";
    const tracking = !crossing && !reduced.matches && (!destination || parked) &&
      (!rest || rest === "sit" || rest === "hello" || napping);
    if (tracking && now >= nextGestureAt && Math.abs(dx) <= (napping ? 48 : 36) &&
        dy >= -42 && dy <= (napping ? 12 : 4)) {
      const area = napping ? "sleep" : dy < -17 ? "back" : "belly";
      const result = cursorGesture(pointerTrail, { x: event.clientX, y: event.clientY, time: now }, area);
      pointerTrail = result.trail;
      if (result.reaction) {
        endRest();
        nextGestureAt = now + 2250;
        if (napping) {
          nextPanelAt = 0;
          nextRestAt = now + 7000;
        }
        beginRest(result.reaction, result.reaction === "stretch" ? 850 : 1500);
        refresh();
        return;
      }
    } else {
      pointerTrail = undefined;
    }
    if (wrapper.dataset.antic && now >= nextHelloAt && Math.abs(dx) <= 46 && Math.abs(dy + 19) <= 25) endRest();
    if (rest || now < nextHelloAt || Math.abs(dx) > 46 || Math.abs(dy + 19) > 25 ||
        wrapper.dataset.motion === "submerged") return;
    nextHelloAt = now + 3500;
    if (lane && tracking && !destination && !callTarget) {
      beginRest("hello", 1400);
    } else {
      // У цели ревью и при уменьшенном движении отвечаем, не меняя маршрут или позу.
      wrapper.dataset.pointerCue = "";
      window.clearTimeout(cueTimer);
      cueTimer = window.setTimeout(() => { delete wrapper.dataset.pointerCue; }, 1350);
    }
  }

  function callPet() {
    if (sleeping || reduced.matches || document.hidden) return;
    callPending = true;
    calledBy = document.activeElement?.closest(composerShelfSelector) ?? null;
    endRest();
    refresh();
  }

  function reposition(time: number) {
    wrapper.style.setProperty("--kitten-right", `${16 + (index % columns()) * 82}px`);
    wrapper.style.setProperty("--kitten-bottom", `${80 + Math.floor(index / columns()) * 72}px`);
    const { lanes: available, elements } = measure(time, reduced.matches);
    const next = partyLanes(available, index, count);
    if (count > 1 && available.length && !reduced.matches && (!next.length || next[0].surface === "window")) {
      const row = Math.floor(index / columns());
      const slots = Math.min(columns(), count - row * columns());
      const width = innerWidth / slots;
      const left = 38 + (index % columns()) * width;
      next.length = 0;
      next.push({ left, right: Math.max(left, left + width - 76), y: Math.max(44, innerHeight - 8 - row * 72),
        block: document.documentElement, pane: document.documentElement, ceiling: 44, surface: "window" });
    }
    if (corner) {
      corner = next.length && !reduced.matches ? napCorner() : undefined;
      if (corner) next.push(corner);
      else goingToNap = false;
    }
    for (const element of observed) if (!elements.has(element)) sizes.unobserve(element);
    for (const element of elements) if (!observed.has(element)) sizes.observe(element);
    observed = elements;

    const same = (value: Lane) => next.find((item) => item.pane === value.pane && item.block === value.block);
    const active = lane && same(lane);
    previous = previous && same(previous);
    panelTarget = panelTarget && same(panelTarget);
    lanes = next;
    const distance = (item: Lane) => Math.hypot(item.y - y, Math.max(item.left - x, x - item.right, 0));
    if (callPending) {
      const composers = next.filter((item) => item.block?.matches(composerShelfSelector));
      callTarget = composers.find((item) => item.block === calledBy)
        ?? composers.reduce<Lane | undefined>((best, item) => !best || distance(item) < distance(best) ? item : best, undefined);
      callPending = Boolean(callTarget);
    }
    const openPanes = new Set(next.map((item) => item.pane));
    for (const pane of visits.keys()) if (!openPanes.has(pane)) visits.delete(pane);
    destination = sleeping || callTarget ? undefined : nearestFinding(next, x, y, active, destination?.finding);
    if (destination || callTarget) {
      panelTarget = undefined;
      goingToNap = false;
    }
    if (!active || active.y !== lane?.y || active.left !== lane?.left || active.right !== lane?.right) traceAnimation?.cancel();
    if (rest && (!active || (destination && active.finding !== destination.finding) || (rest === "hang" && active.y + 48 > (active.floor ?? innerHeight)))) endRest();
    if (active) {
      const landing = crossing && same(crossing.lane);
      if (crossing && landing && landing.y === crossing.lane.y && active.y === lane?.y &&
          crossing.fromX >= active.left && crossing.fromX <= active.right && crossing.x >= landing.left && crossing.x <= landing.right &&
          (!crossing.lane.finding || crossing.lane.finding === destination?.finding)) {
        crossing.lane = landing;
      } else {
        crossing = undefined;
        x = Math.max(active.left, Math.min(active.right, x));
        y = active.y;
      }
      lane = active;
      return;
    }
    crossing = undefined;
    parked = false;
    lane = next.reduce<Lane | undefined>((best, item) => !best || distance(item) < distance(best) ? item : best, undefined);
    if (lane) {
      x = Math.max(lane.left, Math.min(lane.right, x));
      y = lane.y;
      visits.set(lane.pane, performance.now());
    }
  }

  function mark(finding: Element | undefined) {
    if (finding?.hasAttribute("data-kitten-finding")) finding.toggleAttribute("data-kitten-marked", true);
  }

  function tick(time: number) {
    frame = 0;
    const elapsed = Math.min(time - (lastFrame || time), 50);
    lastFrame = time;
    if (dirty && time >= measureAt) {
      dirty = false;
      reposition(time);
      measureAt = time + 80;
    }
    if (reduced.matches) {
      if (wrapper.hasAttribute("data-walking")) {
        syncMotion();
        return;
      }
      if (sleeping) wrapper.dataset.rest = "doze";
      else mark(destination?.finding);
      if (dirty) frame = requestAnimationFrame(tick);
      return;
    }
    wrapper.toggleAttribute("data-walking", Boolean(lane));
    parked = parked && !crossing && Boolean(lane?.finding && lane.finding === destination?.finding);
    if (sleeping) wrapper.dataset.rest = "doze";
    let motion: Motion | undefined;
    if (lane) {
      if (!nextRestAt) nextRestAt = time + 5500 + index * 1150;
      if (!sleeping && !crossing && !destination && !panelTarget && !callTarget && !goingToNap && !rest) {
        if (time >= nextRestAt) {
          if (showNext) {
            showAntic(trick);
            wrapper.dataset.antic = antics[kind][trick].motion;
            trick = (trick + 1) % antics[kind].length;
            beginRest("sit", 2900);
            nextRestAt = time + 9900;
          } else {
            const planned = rests[restIndex++ % rests.length];
            if (kind === "otter" && restIndex % (rests.length * 2) === 0 && lane.block !== wrapper) {
              corner = napCorner();
              goingToNap = true;
              nextRestAt = time + 7000;
            } else {
              const roomToHang = lane.surface !== "window" && lane.y + 48 <= (lane.floor ?? innerHeight);
              beginRest(planned.pose === "hang" && !roomToHang ? "sit" : planned.pose, planned.duration);
              nextRestAt = time + planned.duration + 7000;
            }
          }
          showNext = !showNext;
        } else if (time >= nextPanelAt) {
          panelTarget = nextPanel(lanes, lane, x, visits);
          nextPanelAt = time + 4200;
        }
      }
      if (sleeping || rest) {
        y = lane.y;
      } else if (crossing) {
        crossing.elapsed += elapsed;
        const pose = crossingPose(kind, crossing);
        x = pose.x;
        y = pose.y;
        motion = pose.motion;
        if (!motion) {
          previous = lane;
          lane = crossing.lane;
          if (panelTarget?.pane === lane.pane) {
            visits.set(lane.pane, time);
            panelTarget = undefined;
            nextPanelAt = time + 4700;
          }
          direction = x < (lane.left + lane.right) / 2 ? 1 : -1;
          nextTrickAt = time + 2200;
          if (lane.block === wrapper && goingToNap) {
            goingToNap = false;
            nextRestAt = time + 31_000;
            beginRest("edge-doze", 24_000);
          } else if (lane.block !== wrapper && !goingToNap && corner) {
            corner = undefined;
            lanes = lanes.filter((item) => item.block !== wrapper);
          }
          traceAnimation?.cancel();
          trace.style.transform = `translate(${x - 21}px, ${y - 2}px)`;
          traceAnimation = trace.animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 850, easing: "ease-out" });
          crossing = undefined;
        }
      } else if (destination && lane.finding === destination.finding) {
        const stop = (lane.left + lane.right) / 2;
        const nextX = parked ? stop : stepToward(x, stop, elapsed * 0.08);
        if (!parked && nextX !== x) direction = Math.sign(nextX - x);
        x = nextX;
        if (x === stop) {
          mark(lane.finding);
          parked = true;
        }
        y = lane.y;
      } else {
        const targetLane = callTarget ?? destination ?? (goingToNap ? corner : panelTarget);
        const goal = targetLane ? (targetLane.left + targetLane.right) / 2 : direction > 0 ? lane.right : lane.left;
        const takeoff = Math.max(lane.left, Math.min(lane.right, goal));
        const nextX = stepToward(x, takeoff, elapsed * 0.08);
        if (nextX !== x) direction = Math.sign(nextX - x);
        x = nextX;
        y = lane.y;
        if (x === takeoff && callTarget === lane) {
          callPending = false;
          callTarget = undefined;
          nextPanelAt = time + 4700;
          beginRest("hello", 1600);
        } else if (x === takeoff) {
          const target = targetLane
            ? { lane: targetLane, x: Math.max(targetLane.left, Math.min(targetLane.right, x)) }
            : time >= nextTrickAt ? nextLanding(lanes, lane, x, previous, kind) : undefined;
          if (target) {
            crossing = { ...target, fromX: x, fromY: y, elapsed: 0 };
            if (kind === "hedgehog") {
              const duration = flightDuration(kind, Math.hypot(target.x - x, target.lane.y - y));
              wrapper.style.setProperty("--kitten-roll-time", `${duration}ms`);
            }
            motion = crossingPose(kind, crossing).motion;
            if (Math.abs(target.x - x) > 2) direction = Math.sign(target.x - x);
          } else {
            direction *= -1;
          }
        }
      }
      wrapper.style.setProperty("--kitten-x", `${x - 38}px`);
      wrapper.style.setProperty("--kitten-y", `${y - 43}px`);
      wrapper.style.setProperty("--kitten-facing", String(direction));
    }
    if (motion !== wrapper.dataset.motion) {
      if (motion) wrapper.dataset.motion = motion;
      else delete wrapper.dataset.motion;
    }
    wrapper.toggleAttribute("data-jumping", Boolean(crossing));
    wrapper.toggleAttribute("data-parked", parked);
    if (dirty || (lane && !sleeping && !rest && !parked)) frame = requestAnimationFrame(tick);
  }

  function refresh() {
    dirty = true;
    if (!document.hidden && !frame) frame = requestAnimationFrame(tick);
  }
  function stopMotion() {
    measured = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    lane = undefined;
    previous = undefined;
    destination = undefined;
    panelTarget = undefined;
    corner = undefined;
    goingToNap = false;
    pointerTrail = undefined;
    window.clearTimeout(cueTimer);
    delete wrapper.dataset.pointerCue;
    callPending = false;
    callTarget = undefined;
    calledBy = null;
    traceAnimation?.cancel();
    visits.clear();
    nextPanelAt = 0;
    nextRestAt = 0;
    endRest();
    crossing = undefined;
    parked = false;
    wrapper.removeAttribute("data-walking");
    wrapper.removeAttribute("data-jumping");
    wrapper.removeAttribute("data-parked");
    delete wrapper.dataset.motion;
    nextTrickAt = 0;
    measureAt = 0;
    lastFrame = 0;
  }
  function syncMotion() {
    stopMotion();
    refresh();
  }
  const changes = new MutationObserver((records) => {
    if (layoutChanged(records)) refresh();
  });
  changes.observe(document.body, { childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ["class", "style", "hidden", "inert", "aria-hidden", "aria-expanded", "aria-modal", "role", "data-state",
      "data-panel-size", "data-collapsed", "data-sidebar-thread-id", "data-timeline-row-id", "data-kitten-finding", "open"] });
  if (!index) window.addEventListener(callPetEvent, callPet);
  window.addEventListener("pointermove", pointerMoved, { capture: true, passive: true });
  window.addEventListener("scroll", refresh, { capture: true, passive: true });
  window.addEventListener("resize", refresh, { passive: true });
  reduced.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();
  return () => {
    stopMotion();
    changes.disconnect();
    sizes.disconnect();
    window.removeEventListener(callPetEvent, callPet);
    window.removeEventListener("pointermove", pointerMoved, true);
    window.removeEventListener("scroll", refresh, true);
    window.removeEventListener("resize", refresh);
    reduced.removeEventListener("change", syncMotion);
    document.removeEventListener("visibilitychange", syncMotion);
  };
}
