import { describe, expect, it } from "vite-plus/test";

import {
  keepForkShelfDockOpenShelfRows,
  partitionForkShelfDockNodes,
  resolveForkShelfDockOpenShelf,
  resolveForkShelfDockResizedHeightFraction,
} from "./ForkShelfDock.logic";

/** Read the shelf name of a test node such as `header:settled`, else null. */
const readTestHeader = (node: string) => (node.startsWith("header:") ? node.slice(7) : null);

describe("partitionForkShelfDockNodes", () => {
  it("keeps the rows before the first shelf header in the list", () => {
    const partition = partitionForkShelfDockNodes(
      [
        "pinned-header",
        "pinned-1",
        "active-1",
        "header:working",
        "working-1",
        "header:snoozed",
        "header:settled",
        "settled-placeholder",
        "settled-1",
        "settled-show-more",
      ],
      readTestHeader,
    );
    expect(partition.listNodes).toEqual(["pinned-header", "pinned-1", "active-1"]);
    expect(partition.shelves).toEqual([
      { header: "working", rows: ["working-1"] },
      { header: "snoozed", rows: [] },
      // The "Show more" row is a list child after the Settled rows, so it goes with Settled.
      { header: "settled", rows: ["settled-placeholder", "settled-1", "settled-show-more"] },
    ]);
  });

  it("keeps all rows in the list when it finds no shelf header", () => {
    const nodes = ["active-1", "settled-1"];
    expect(partitionForkShelfDockNodes(nodes, readTestHeader)).toEqual({
      listNodes: nodes,
      shelves: [],
    });
  });
});

describe("resolveForkShelfDockOpenShelf", () => {
  it.each([
    { openShelf: null, shelf: "settled", expanded: true, next: "settled" },
    { openShelf: "snoozed", shelf: "settled", expanded: true, next: "settled" },
    { openShelf: "settled", shelf: "settled", expanded: false, next: null },
    // A closed shelf that collapses again must not close the open one.
    { openShelf: "snoozed", shelf: "settled", expanded: false, next: "snoozed" },
  ] as const)(
    "open=$openShelf, $shelf expanded=$expanded: $next",
    ({ openShelf, shelf, expanded, next }) => {
      expect(resolveForkShelfDockOpenShelf(openShelf, shelf, expanded)).toBe(next);
    },
  );
});

describe("keepForkShelfDockOpenShelfRows", () => {
  // Upstream lists the open thread below each collapsed shelf header.
  const upstreamShelfRows = {
    visibleWorkingThreads: ["open-thread"],
    visibleSnoozedThreads: ["snoozed-1", "snoozed-2"],
    renderedSettledThreads: ["open-thread"],
    settledCount: 40,
  };

  it("keeps only the rows of the open shelf", () => {
    expect(keepForkShelfDockOpenShelfRows(upstreamShelfRows, "snoozed")).toEqual({
      visibleWorkingThreads: [],
      visibleSnoozedThreads: ["snoozed-1", "snoozed-2"],
      renderedSettledThreads: [],
      settledCount: 40,
    });
  });

  it("lists no shelf row when all shelves are closed", () => {
    expect(keepForkShelfDockOpenShelfRows(upstreamShelfRows, null)).toEqual({
      visibleWorkingThreads: [],
      visibleSnoozedThreads: [],
      renderedSettledThreads: [],
      settledCount: 40,
    });
  });
});

describe("resolveForkShelfDockResizedHeightFraction", () => {
  const column = { columnHeight: 1000, startHeightFraction: 0.55 };

  it.each([
    // A long shelf fills the limit, so the limit follows the pointer in the two directions.
    { name: "long shelf, pointer up", allRowsHeight: 2000, pointerHeight: 700, next: 0.7 },
    { name: "long shelf, pointer down", allRowsHeight: 2000, pointerHeight: 300, next: 0.3 },
    // A short shelf has its handle below the limit. A pointer above the rows changes nothing.
    {
      name: "short shelf, pointer above its rows",
      allRowsHeight: 250,
      pointerHeight: 400,
      next: 0.55,
    },
    {
      name: "short shelf, pointer above the limit",
      allRowsHeight: 250,
      pointerHeight: 700,
      next: 0.7,
    },
    {
      name: "short shelf, pointer into its rows",
      allRowsHeight: 250,
      pointerHeight: 200,
      next: 0.2,
    },
    { name: "pointer below the minimum", allRowsHeight: 250, pointerHeight: 20, next: 0.15 },
  ])("$name: $next", ({ allRowsHeight, pointerHeight, next }) => {
    expect(
      resolveForkShelfDockResizedHeightFraction({ ...column, allRowsHeight, pointerHeight }),
    ).toBe(next);
  });
});
