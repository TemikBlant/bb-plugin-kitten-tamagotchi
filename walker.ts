export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Lane = { left: number; right: number; y: number; pane?: Element; finding?: Element };

export function stepToward(x: number, target: number, maxStep: number) {
  return Math.abs(target - x) <= maxStep ? target : x + Math.sign(target - x) * maxStep;
}

export function laneFromBounds(block: Bounds, viewport: Bounds): Lane | undefined {
  const left = Math.max(block.left, viewport.left) + 38;
  const right = Math.min(block.right, viewport.right) - 38;
  if (right - left < 10 || block.top < viewport.top + 44 || block.top >= viewport.bottom) return;
  return { left, right, y: block.top - 2 };
}

export function nextLanding(lanes: Lane[], source: Lane, x: number, previous?: Lane) {
  return lanes.flatMap((lane) => {
    const height = Math.abs(lane.y - source.y);
    const landingX = Math.max(lane.left, Math.min(lane.right, x));
    const distance = Math.abs(landingX - x);
    if (lane.pane !== source.pane || height < 16 || height > 170 || distance > 170) return [];
    return [{ lane, x: landingX, score: height + distance * 1.25 + (lane === previous ? 60 : 0) }];
  }).sort((a, b) => a.score - b.score)[0];
}

export function nearestFinding(lanes: Lane[], x: number, y: number, source?: Lane): Lane | undefined {
  const distance = (lane: Lane) => Math.hypot((lane.left + lane.right) / 2 - x, lane.y - y);
  return lanes.filter((lane) => lane.finding && (!source || lane.pane === source.pane))
    .reduce<Lane | undefined>((best, lane) => !best || distance(lane) < distance(best) ? lane : best, undefined);
}

function visibleLanes(): Lane[] {
  const viewport = { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
  const lanes: Lane[] = [];
  const clips = new Map<Element, Bounds>();
  const range = document.createRange();
  // Эти атрибуты ставит лента BB. Из текста используем только геометрию, не содержимое.
  for (const row of Array.from(document.querySelectorAll("[data-timeline-row-id]")).slice(-100)) {
    const rowBounds = row.getBoundingClientRect();
    if (rowBounds.bottom <= 0 || rowBounds.top >= viewport.bottom) continue;
    let scroll = row.parentElement;
    while (scroll && !/(auto|scroll|overlay)/.test(getComputedStyle(scroll).overflowY)) scroll = scroll.parentElement;
    let clip = scroll ? clips.get(scroll) : viewport;
    if (scroll && !clip) {
      const bounds = scroll.getBoundingClientRect();
      clip = { left: Math.max(viewport.left, bounds.left), right: Math.min(viewport.right, bounds.right),
        top: Math.max(viewport.top, bounds.top), bottom: Math.min(viewport.bottom, bounds.bottom) };
      clips.set(scroll, clip);
    }
    if (!clip || rowBounds.bottom <= clip.top || rowBounds.top >= clip.bottom) continue;
    const add = (bounds: Bounds) => {
      const lane = laneFromBounds(bounds, clip);
      if (lane) lanes.push({ ...lane, pane: scroll ?? undefined });
    };
    const before = lanes.length;
    for (const finding of Array.from(row.querySelectorAll("[data-kitten-finding] > summary"))) {
      const area = laneFromBounds(finding.getBoundingClientRect(), clip);
      if (area && finding.parentElement) lanes.push({ ...area, pane: scroll ?? undefined, finding: finding.parentElement });
    }
    for (const block of Array.from(row.querySelectorAll("[data-markdown-preview] :is(p, h1, h2, h3, h4, li, pre, blockquote, table)")).slice(0, 100)) {
      const bounds = block.getBoundingClientRect();
      if (bounds.top < clip.top + 44 || bounds.top >= clip.bottom) continue;
      if (block.matches("pre, blockquote, table")) {
        add(bounds);
      } else if (!block.closest("pre, blockquote, table") && !(block.matches("li") && block.querySelector(":scope > p"))) {
        range.selectNodeContents(block);
        const rects = Array.from(range.getClientRects()).filter((rect) => rect.width > 0);
        if (!rects.length) continue;
        const first = rects[0];
        const line = rects.filter((rect) => Math.abs(rect.top - first.top) <= 5);
        add({ left: Math.min(...line.map((rect) => rect.left)), right: Math.max(...line.map((rect) => rect.right)), top: first.top, bottom: first.bottom });
      }
    }
    if (before === lanes.length) add(rowBounds);
  }
  return lanes;
}

export function walk(wrapper: HTMLDivElement): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let lanes: Lane[] = [];
  let lane: Lane | undefined;
  let previous: Lane | undefined;
  let x = 0;
  let y = 0;
  let direction = 1;
  let jump: { lane: Lane; x: number; fromX: number; fromY: number; start: number } | undefined;
  let frame = 0;
  let lastFrame = 0;
  let measureAt = 0;
  let destination: Lane | undefined;
  let parked = false;

  function reposition() {
    const next = visibleLanes();
    const same = (value: Lane) => next.find((item) => item.pane === value.pane && (value.finding
      ? item.finding === value.finding
      : !item.finding && Math.abs(item.y - value.y) < 3 && Math.abs(item.left - value.left) < 4 && Math.abs(item.right - value.right) < 4));
    const active = lane && same(lane);
    previous = previous && same(previous);
    lanes = next;
    destination = (destination?.finding && next.find((item) => item.finding === destination?.finding))
      || nearestFinding(next, x || innerWidth / 2, y || innerHeight * 0.6, active);
    if (active && (!jump || same(jump.lane))) {
      lane = active;
      if (jump) jump.lane = same(jump.lane) ?? jump.lane;
      return;
    }
    jump = undefined;
    parked = false;
    lane = next.filter((item) => !destination || item.pane === destination.pane).reduce<Lane | undefined>((best, item) => !best || Math.abs(item.y - (y || innerHeight * 0.6)) < Math.abs(best.y - (y || innerHeight * 0.6)) ? item : best, undefined);
    if (lane) {
      x = Math.max(lane.left, Math.min(lane.right, x || innerWidth / 2));
      y = lane.y;
    }
  }

  function tick(time: number) {
    const elapsed = Math.min(time - (lastFrame || time), 50);
    lastFrame = time;
    if (time >= measureAt) {
      reposition();
      measureAt = time + 650;
    }
    wrapper.toggleAttribute("data-walking", Boolean(lane));
    parked = parked && !jump && Boolean(lane?.finding && lane.finding === destination?.finding);
    if (lane) {
      if (jump) {
        const t = Math.min(1, (time - jump.start) / 550);
        x = jump.fromX + (jump.x - jump.fromX) * t;
        y = jump.fromY + (jump.lane.y - jump.fromY) * t - 44 * Math.sin(Math.PI * t);
        if (t === 1) {
          previous = lane;
          lane = jump.lane;
          direction = x < (lane.left + lane.right) / 2 ? 1 : -1;
          jump = undefined;
        }
      } else if (destination && lane.finding === destination.finding) {
        const stop = (lane.left + lane.right) / 2;
        const nextX = parked ? stop : stepToward(x, stop, elapsed * 0.08);
        if (!parked && nextX !== x) direction = Math.sign(nextX - x);
        x = nextX;
        if (x === stop) {
          if (lane.finding?.hasAttribute("data-kitten-finding") && !lane.finding.hasAttribute("data-kitten-marked")) {
            lane.finding.setAttribute("data-kitten-marked", "");
          }
          parked = true;
        }
        y = lane.y;
      } else {
        const goal = destination ? (destination.left + destination.right) / 2 : direction > 0 ? lane.right : lane.left;
        const takeoff = Math.max(lane.left, Math.min(lane.right, goal));
        const nextX = stepToward(x, takeoff, elapsed * 0.08);
        if (nextX !== x) direction = Math.sign(nextX - x);
        x = nextX;
        y = lane.y;
        if (x === takeoff) {
          const target = destination
            ? { lane: destination, x: Math.max(destination.left, Math.min(destination.right, x)) }
            : nextLanding(lanes, lane, x, previous);
          if (target) {
            jump = { ...target, fromX: x, fromY: y, start: time };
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
    wrapper.toggleAttribute("data-jumping", Boolean(jump));
    wrapper.toggleAttribute("data-parked", parked);
    frame = requestAnimationFrame(tick);
  }

  function refresh() { measureAt = Math.min(measureAt, lastFrame + 80); }
  function syncMotion() {
    cancelAnimationFrame(frame);
    wrapper.removeAttribute("data-walking");
    if (reduced.matches || document.hidden) return;
    measureAt = 0;
    lastFrame = 0;
    frame = requestAnimationFrame(tick);
  }
  window.addEventListener("scroll", refresh, { capture: true, passive: true });
  window.addEventListener("resize", refresh, { passive: true });
  reduced.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", refresh, true);
    window.removeEventListener("resize", refresh);
    reduced.removeEventListener("change", syncMotion);
    document.removeEventListener("visibilitychange", syncMotion);
  };
}
