import type { CollisionDetection } from "@dnd-kit/core";
import type { SortingStrategy } from "@dnd-kit/sortable";

import { sidebarMarkerId, type SidebarListItem, type SidebarListMarker } from "../Sidebar.logic";
import { isForkShelfDockShelf } from "./ForkShelfDock.logic";

/** The drawer of the Settled shelf. A drop there settles, the same as a drop on its tab. */
const SETTLED_DRAWER_SELECTOR = '[data-slot="sidebar-shelf-dock-drawer"][data-shelf="settled"]';

const SHELF_HEADER_MARKERS: ReadonlySet<SidebarListMarker> = new Set([
  "working-header",
  "snoozed-header",
  "settled-header",
]);

function isShelfHeader(item: SidebarListItem): boolean {
  return item.kind === "marker" && SHELF_HEADER_MARKERS.has(item.marker);
}

/**
 * Wrap the upstream sorting strategy so it gives no transform from the first shelf header on.
 * The upstream strategy projects all rows into one column. The dock rows are in a different
 * region, so a projected offset would move them to a wrong place.
 */
export function keepForkShelfDockRowsStill(
  strategy: SortingStrategy,
  items: readonly SidebarListItem[],
): SortingStrategy {
  const firstShelfHeaderIndex = items.findIndex(isShelfHeader);
  if (firstShelfHeaderIndex < 0) return strategy;
  return (layout) => (layout.index >= firstShelfHeaderIndex ? null : strategy(layout));
}

function rectContainsPoint(rect: DOMRect, point: { x: number; y: number }): boolean {
  return (
    point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom
  );
}

/**
 * Wrap the upstream collision detection for the dock. Above the dock, upstream decides, but it
 * can never pick a dock row. Inside the dock, only the Settled tab and the open Settled drawer
 * accept a drop. A drag that starts in the dock has no drop target in the sidebar.
 */
export function createForkShelfDockCollisionDetection(input: {
  readonly detection: CollisionDetection;
  readonly items: readonly SidebarListItem[];
  readonly dock: HTMLElement | null;
  readonly isValidTarget: (id: string) => boolean;
}): CollisionDetection {
  const { detection, items, dock, isValidTarget } = input;
  const settledHeaderId = sidebarMarkerId("settled-header");
  return (args) => {
    const { active, pointerCoordinates: pointer } = args;
    if (dock === null || pointer === null) return detection(args);
    const stay = [{ id: active.id }];
    const source = items.find((item) => item.kind !== "marker" && item.key === active.id);
    const sourceSection = source === undefined || source.kind === "marker" ? null : source.section;
    if (isForkShelfDockShelf(sourceSection)) return stay;
    const nodeOf = (id: string | number) =>
      args.droppableContainers.find((container) => container.id === id)?.node.current ?? null;
    // Layout shifts during a drag leave dnd-kit's measured rects stale, so read the live ones.
    if (pointer.y < dock.getBoundingClientRect().top) {
      const collisions = detection(args);
      const overNode = collisions[0] === undefined ? null : nodeOf(collisions[0].id);
      return overNode !== null && dock.contains(overNode) ? stay : collisions;
    }
    const settledTargets = [nodeOf(settledHeaderId), dock.querySelector(SETTLED_DRAWER_SELECTOR)];
    const overSettled = settledTargets.some(
      (target) => target !== null && rectContainsPoint(target.getBoundingClientRect(), pointer),
    );
    return overSettled && isValidTarget(settledHeaderId) ? [{ id: settledHeaderId }] : stay;
  };
}

/**
 * Give the part of the upstream drag reach that the dock makes wrong. Upstream reads the free
 * space of the list from the margin of the first shelf header, and it can count a Settled hint
 * row. With the dock, the list has no shelf header and no Settled hint.
 */
export function resolveForkShelfDockDragReachExcess(
  threadList: HTMLElement,
  countedSettledHintHeight: number,
): number {
  const lastListRow = threadList.lastElementChild;
  if (!(lastListRow instanceof HTMLElement)) return countedSettledHintHeight;
  // The list is the offset parent of its rows, so these values share one origin.
  const listFreeSpace =
    threadList.clientHeight - (lastListRow.offsetTop + lastListRow.offsetHeight);
  return countedSettledHintHeight + Math.max(0, listFreeSpace);
}

/**
 * Find the list that an action sweep moves through: the drawer list when it holds the row where
 * the sweep started, else the sidebar thread list. `dock` is null with the dock off.
 */
export function resolveForkShelfDockSweepList(
  threadList: HTMLElement,
  dock: HTMLElement | null,
  originThreadKey: string,
): HTMLElement {
  const drawerList = dock?.querySelector<HTMLElement>('[data-slot="sidebar-shelf-dock-list"]');
  const holdsOrigin =
    drawerList?.querySelector(`li[data-thread-item="${CSS.escape(originThreadKey)}"]`) != null;
  return drawerList != null && holdsOrigin ? drawerList : threadList;
}
