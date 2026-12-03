export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Lane = { left: number; right: number; y: number; pane?: Element; block?: Element; finding?: Element; ceiling?: number; floor?: number; surface?: "chrome" | "window" };

export function laneFromBounds(block: Bounds, viewport: Bounds): Lane | undefined {
  const left = Math.max(block.left, viewport.left) + 38;
  const right = Math.min(block.right, viewport.right) - 38;
  if (right - left < 10 || block.top < viewport.top + 44 || block.top >= viewport.bottom) return;
  return { left, right, y: block.top - 2 };
}

const rowSelector = "[data-timeline-row-id]";
const sidebar = '[data-sidebar="sidebar"]';
const secondary = "aside[data-surface-tone]";
const mainPane = "[data-split-pane-id], [data-pane-content], [data-app-content-shell], main";
const paneSelector = [sidebar, secondary, mainPane].join(", ");
const modalSelector = 'dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"], [role="dialog"][data-state="open"]';
const overlaySelector = ".kitten-walk, .kitten-landing-trace";
export const composerShelfSelector = "[data-app-composer]";
const hiddenSelector = '[hidden], [inert], [aria-hidden="true"]';

// Текст названий тредов и вкладок нам не нужен. BB даёт им собственные атрибуты.
const shelfSelector = [
  "[data-sidebar-thread-id]", '[data-sidebar="group-label"]', '[data-sidebar="footer"]',
  '[data-sidebar-navigation-placement="list"] :is(button, a)',
  composerShelfSelector, "[data-new-thread-footer]", "header",
  '[data-testid="thread-secondary-panel-top-chrome"]',
  "h1", "h2", "h3", '[role="toolbar"]', '[role="tablist"]',
  secondary + ' [role="treeitem"]', secondary + " dt",
].join(", ");
const headerShelf = 'header, [data-testid="thread-secondary-panel-top-chrome"]';
const layoutRoots = [paneSelector, rowSelector, modalSelector, "[data-panel]", "[data-panel-group]", "[data-sidebar]", "[data-timeline-row-list]"].join(", ");

export function layoutChanged(records: MutationRecord[]): boolean {
  return records.some((record) => {
    const target = record.target instanceof Element ? record.target : record.target.parentElement;
    if (!target || target.closest(overlaySelector)) return false;
    if (record.type === "attributes") {
      if (record.attributeName === "data-kitten-marked") return false;
      if (record.attributeName === "style" || record.attributeName === "class") {
        return Boolean(target.closest(rowSelector)) || target.matches(layoutRoots) || target.matches(shelfSelector) ||
          Boolean(target.firstElementChild && target.querySelector(layoutRoots + ", " + shelfSelector));
      }
      return true;
    }
    if (record.type === "characterData") return Boolean(target.closest(rowSelector + ", " + shelfSelector));
    // Сам питомец монтируется в конце документа и меняет позу, даже когда остальная страница стоит.
    return [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some((node) =>
      !(node instanceof Element && node.matches(overlaySelector)));
  });
}

function intersection(a: Bounds, b: Bounds): Bounds {
  return { left: Math.max(a.left, b.left), right: Math.min(a.right, b.right),
    top: Math.max(a.top, b.top), bottom: Math.min(a.bottom, b.bottom) };
}

function inView(box: Bounds) {
  return box.right > box.left && box.bottom > box.top;
}

export function visibleLanes(onlyFindings: boolean, observed: Set<Element>): Lane[] {
  const viewport: Bounds = { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
  const lanes: Lane[] = [];
  const isVisible = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (Array.from(document.querySelectorAll(modalSelector)).some((el) =>
    !el.closest(hiddenSelector) && isVisible(el) && el.getClientRects().length)) return lanes;

  const ranges = document.createRange();
  const boundsCache = new Map<Element, DOMRect>();
  const bounds = (el: Element) => {
    let box = boundsCache.get(el);
    if (!box) { box = el.getBoundingClientRect(); boundsCache.set(el, box); }
    return box;
  };
  type Context = { clip: Bounds; scroll?: Element };
  const contexts = new Map<Element, Context>();
  const page: Context = { clip: viewport };
  function childrenOf(parent: Element | null): Context {
    if (!parent || parent === document.documentElement) return page;
    const cached = contexts.get(parent);
    if (cached) return cached;
    const above = childrenOf(parent.parentElement);
    const style = getComputedStyle(parent);
    let clip = above.clip;
    const clipsX = style.overflowX !== "visible";
    const clipsY = style.overflowY !== "visible";
    if ((clipsX || clipsY) && style.display !== "contents") {
      const area = bounds(parent);
      clip = { left: clipsX ? Math.max(clip.left, area.left) : clip.left,
        right: clipsX ? Math.min(clip.right, area.right) : clip.right,
        top: clipsY ? Math.max(clip.top, area.top) : clip.top,
        bottom: clipsY ? Math.min(clip.bottom, area.bottom) : clip.bottom };
    }
    const result = { clip, scroll: /^(auto|scroll|overlay)$/.test(style.overflowY) ? parent : above.scroll };
    contexts.set(parent, result);
    return result;
  }

  function add(block: Element, box: Bounds, pane: Element, room: Bounds, bottomEdge = false, surface?: "chrome", finding?: Element) {
    const clip = childrenOf(block.parentElement).clip;
    const visible = intersection(box, clip);
    if (!inView(visible) || !isVisible(block)) return;
    const edge = bottomEdge ? box.bottom : box.top;
    if (edge < visible.top || edge > visible.bottom) return;
    const lane = laneFromBounds({ ...visible, top: edge }, { ...room, left: visible.left, right: visible.right });
    if (!lane) return;
    const probeY = bottomEdge ? visible.bottom - 1 : visible.top + 1;
    const hit = document.elementFromPoint((lane.left + lane.right) / 2, probeY);
    if (!hit || (!block.contains(hit) && !hit.contains(block))) return;
    lanes.push({ ...lane, ceiling: room.top + 44, floor: room.bottom, pane, block, surface, finding });
    observed.add(pane);
  }

  for (const row of Array.from(document.querySelectorAll(onlyFindings ? rowSelector + ":has([data-kitten-finding])" : rowSelector))) {
    if (!inView(intersection(bounds(row), viewport)) || row.closest(hiddenSelector) || !isVisible(row)) continue;
    const context = childrenOf(row.parentElement);
    if (!inView(intersection(bounds(row), context.clip))) continue;
    const pane = context.scroll ?? row.closest(mainPane) ?? document.body;
    const room = intersection(bounds(pane), childrenOf(pane.parentElement).clip);
    observed.add(pane);
    observed.add(row);
    const before = lanes.length;
    for (const summary of Array.from(row.querySelectorAll("[data-kitten-finding] > summary"))) {
      if (summary.parentElement) add(summary, bounds(summary), pane, room, false, undefined, summary.parentElement);
    }
    if (onlyFindings) continue;
    for (const block of Array.from(row.querySelectorAll("[data-markdown-preview] :is(p, h1, h2, h3, h4, li, pre, blockquote, table)"))) {
      const box = bounds(block);
      if (box.top < room.top + 44 || box.top >= room.bottom || !inView(intersection(box, context.clip))) continue;
      if (block.matches("pre, blockquote, table")) {
        add(block, box, pane, room);
      } else if (!block.closest("pre, blockquote, table") && !(block.matches("li") && block.querySelector(":scope > p"))) {
        ranges.selectNodeContents(block);
        let line: Bounds | undefined;
        const rects = ranges.getClientRects();
        for (let i = 0; i < rects.length; i++) {
          const rect = rects[i];
          if (!rect.width) continue;
          if (!line) line = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
          else if (Math.abs(rect.top - line.top) <= 5) {
            line.left = Math.min(line.left, rect.left);
            line.right = Math.max(line.right, rect.right);
          } else break;
        }
        if (line) add(block, line, pane, room);
      }
    }
    if (before === lanes.length) add(row, bounds(row), pane, room);
  }

  if (onlyFindings) return lanes;
  for (const shelf of Array.from(document.querySelectorAll(shelfSelector))) {
    if (shelf.closest(rowSelector) || !inView(intersection(bounds(shelf), viewport))) continue;
    const pane = shelf.closest(sidebar) ?? shelf.closest(secondary) ?? shelf.closest("[data-split-pane-id]") ?? shelf.closest(mainPane);
    if (!pane || shelf.closest(hiddenSelector) || shelf.closest(overlaySelector) || !isVisible(shelf)) continue;
    // В панели сведений dt узкий. Настоящая полка — вся строка с термином и значением.
    const block = shelf.matches("dt") ? shelf.parentElement : shelf;
    if (!block || (shelf.matches('[role="toolbar"], [role="tablist"]') && shelf.closest(headerShelf))) continue;
    const room = intersection(bounds(pane), childrenOf(pane.parentElement).clip);
    add(block, bounds(block), pane, room, shelf.matches(headerShelf), "chrome");
  }

  if (!lanes.length) {
    const floor = laneFromBounds({ ...viewport, top: viewport.bottom - 1 }, viewport);
    if (floor) lanes.push({ ...floor, surface: "window", pane: document.documentElement,
      block: document.documentElement, ceiling: 44, floor: viewport.bottom });
  }
  return lanes;
}
