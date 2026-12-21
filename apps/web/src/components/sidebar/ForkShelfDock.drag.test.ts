import type { CollisionDetection } from "@dnd-kit/core";
import type { SortingStrategy } from "@dnd-kit/sortable";
import { describe, expect, it } from "vite-plus/test";

import {
  sidebarMarkerId,
  type SidebarListItem,
  type SidebarListMarker,
  type SidebarSection,
} from "../Sidebar.logic";
import {
  createForkShelfDockCollisionDetection,
  keepForkShelfDockRowsStill,
} from "./ForkShelfDock.drag";

const thread = (key: string, section: SidebarSection): SidebarListItem => ({
  kind: "thread",
  key,
  section,
});
const marker = (marker: SidebarListMarker): SidebarListItem => ({ kind: "marker", marker });

const ITEMS = [
  thread("active-1", "active"),
  thread("active-2", "active"),
  marker("snoozed-header"),
  thread("snoozed-1", "snoozed"),
  marker("settled-header"),
  thread("settled-1", "settled"),
];
const SETTLED_HEADER_ID = sidebarMarkerId("settled-header");
const SNOOZED_HEADER_ID = sidebarMarkerId("snoozed-header");

interface TestBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Make a fake element with a fixed place on the page. */
const element = (box: TestBox) => ({ getBoundingClientRect: () => box }) as HTMLElement;

describe("keepForkShelfDockRowsStill", () => {
  const moveDown: SortingStrategy = () => ({ x: 0, y: 40, scaleX: 1, scaleY: 1 });
  const layoutAt = (index: number) => ({ index }) as Parameters<SortingStrategy>[0];

  it("gives no transform from the first shelf header on", () => {
    const strategy = keepForkShelfDockRowsStill(moveDown, ITEMS);
    expect(strategy(layoutAt(1))).toEqual({ x: 0, y: 40, scaleX: 1, scaleY: 1 });
    expect(strategy(layoutAt(2))).toBeNull();
    expect(strategy(layoutAt(5))).toBeNull();
  });

  it("returns the upstream strategy for a list with no shelf header", () => {
    expect(keepForkShelfDockRowsStill(moveDown, ITEMS.slice(0, 2))).toBe(moveDown);
  });
});

describe("createForkShelfDockCollisionDetection", () => {
  // The thread list ends at y=600. Below it, the dock has the Settled drawer, then the tabs.
  const DOCK_BOX = { left: 0, right: 256, top: 600, bottom: 892 };
  const settledDrawer = element({ left: 0, right: 256, top: 600, bottom: 860 });
  const snoozedTab = element({ left: 8, right: 128, top: 860, bottom: 892 });
  const settledTab = element({ left: 130, right: 248, top: 860, bottom: 892 });
  const dockNodes: unknown[] = [settledDrawer, snoozedTab, settledTab];
  const dock = {
    getBoundingClientRect: () => DOCK_BOX,
    contains: (node: unknown) => dockNodes.includes(node),
    querySelector: () => settledDrawer,
  } as unknown as HTMLElement;
  const droppableContainers = [
    { id: "active-2", node: { current: element({ left: 0, right: 256, top: 100, bottom: 180 }) } },
    { id: SNOOZED_HEADER_ID, node: { current: snoozedTab } },
    { id: SETTLED_HEADER_ID, node: { current: settledTab } },
  ];
  const ABOVE_DOCK = { x: 128, y: 300 };
  const ON_SETTLED_DRAWER = { x: 128, y: 700 };
  const ON_SNOOZED_TAB = { x: 60, y: 870 };
  const ON_SETTLED_TAB = { x: 200, y: 870 };

  /** Resolve the drop target id for a drag of `activeId` with the pointer at `pointer`. */
  const detect = (input: {
    activeId: string;
    pointer: { x: number; y: number };
    upstreamOverId?: string;
    settleAllowed?: boolean;
    dock?: HTMLElement | null;
  }) => {
    const upstream: CollisionDetection = () => [{ id: input.upstreamOverId ?? "active-2" }];
    const detection = createForkShelfDockCollisionDetection({
      detection: upstream,
      items: ITEMS,
      dock: input.dock === undefined ? dock : input.dock,
      isValidTarget: () => input.settleAllowed ?? true,
    });
    const collisions = detection({
      active: { id: input.activeId },
      pointerCoordinates: input.pointer,
      droppableContainers,
    } as unknown as Parameters<CollisionDetection>[0]);
    return collisions[0]?.id;
  };

  it.each([
    { name: "above the dock, upstream decides", pointer: ABOVE_DOCK, over: "active-2" },
    { name: "the Settled drawer settles", pointer: ON_SETTLED_DRAWER, over: SETTLED_HEADER_ID },
    { name: "the Settled tab settles", pointer: ON_SETTLED_TAB, over: SETTLED_HEADER_ID },
    { name: "the Snoozed tab takes no drop", pointer: ON_SNOOZED_TAB, over: "active-1" },
  ])("drag from Active: $name", ({ pointer, over }) => {
    expect(detect({ activeId: "active-1", pointer })).toBe(over);
  });

  it("keeps the row in place when upstream picks a dock node from above the dock", () => {
    const over = detect({
      activeId: "active-1",
      pointer: ABOVE_DOCK,
      upstreamOverId: SNOOZED_HEADER_ID,
    });
    expect(over).toBe("active-1");
  });

  it("keeps the row in place on the Settled tab when the settle is not allowed", () => {
    const over = detect({ activeId: "active-1", pointer: ON_SETTLED_TAB, settleAllowed: false });
    expect(over).toBe("active-1");
  });

  it("gives a drag that starts in the dock no drop target", () => {
    expect(detect({ activeId: "settled-1", pointer: ABOVE_DOCK })).toBe("settled-1");
  });

  it("lets upstream decide when the dock is not mounted", () => {
    const over = detect({ activeId: "settled-1", pointer: ON_SETTLED_TAB, dock: null });
    expect(over).toBe("active-2");
  });
});
