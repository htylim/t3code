/** The shelves that the dock shows as tabs, in tab order. */
export const FORK_SHELF_DOCK_SHELVES = ["working", "snoozed", "settled"] as const;

export type ForkShelfDockShelf = (typeof FORK_SHELF_DOCK_SHELVES)[number];

/** The dock height limit as a part of the sidebar column height, when the user set none. */
export const FORK_SHELF_DOCK_DEFAULT_HEIGHT_FRACTION = 0.55;
export const FORK_SHELF_DOCK_MIN_HEIGHT_FRACTION = 0.15;
export const FORK_SHELF_DOCK_MAX_HEIGHT_FRACTION = 0.85;
/** One keyboard step of the resize handle. */
export const FORK_SHELF_DOCK_HEIGHT_FRACTION_STEP = 0.05;

/** Tell if a sidebar section is one of the dock shelves. */
export function isForkShelfDockShelf(
  section: string | null | undefined,
): section is ForkShelfDockShelf {
  return FORK_SHELF_DOCK_SHELVES.some((shelf) => shelf === section);
}

/**
 * Tell if a drag that starts in this section belongs to the dock.
 * Dock rows do not sort. They only drag out as chat context, the same as Working rows upstream.
 */
export function forkShelfDockOwnsDrag(
  dockEnabled: boolean,
  activeSection: string | null | undefined,
): boolean {
  return dockEnabled && isForkShelfDockShelf(activeSection);
}

/**
 * Resolve the open shelf after one shelf expands or collapses. The dock opens one shelf at a
 * time: a shelf that expands replaces the open one, and a shelf that collapses closes the dock
 * only if it was the open one.
 */
export function resolveForkShelfDockOpenShelf(
  openShelf: ForkShelfDockShelf | null,
  shelf: ForkShelfDockShelf,
  expanded: boolean,
): ForkShelfDockShelf | null {
  if (expanded) return shelf;
  return openShelf === shelf ? null : openShelf;
}

/** The thread rows of the three shelves, as the upstream sidebar derives them. */
export interface ForkShelfDockShelfRows {
  readonly visibleWorkingThreads: readonly unknown[];
  readonly visibleSnoozedThreads: readonly unknown[];
  readonly renderedSettledThreads: readonly unknown[];
}

/**
 * Remove the rows of the closed shelves. Upstream keeps the open thread as a row below a
 * collapsed shelf header. The dock does not show that row, so it must not stay a listed
 * thread: selection and keyboard jumps would use a row that is not there.
 */
export function keepForkShelfDockOpenShelfRows<ShelfRows extends ForkShelfDockShelfRows>(
  shelfRows: ShelfRows,
  openShelf: ForkShelfDockShelf | null,
): ShelfRows {
  return {
    ...shelfRows,
    visibleWorkingThreads: openShelf === "working" ? shelfRows.visibleWorkingThreads : [],
    visibleSnoozedThreads: openShelf === "snoozed" ? shelfRows.visibleSnoozedThreads : [],
    renderedSettledThreads: openShelf === "settled" ? shelfRows.renderedSettledThreads : [],
  };
}

/** Keep a dock height fraction inside the limits of the resize handle. */
export function clampForkShelfDockHeightFraction(heightFraction: number): number {
  return Math.min(
    FORK_SHELF_DOCK_MAX_HEIGHT_FRACTION,
    Math.max(FORK_SHELF_DOCK_MIN_HEIGHT_FRACTION, heightFraction),
  );
}

/**
 * Resolve the dock height limit while the user drags the resize handle. The limit follows the
 * pointer. A drawer with few rows is shorter than the limit, so its handle is below the limit:
 * there the limit goes down only when the pointer makes the drawer shorter.
 */
export function resolveForkShelfDockResizedHeightFraction(input: {
  /** The distance from the dock bottom up to the pointer. */
  readonly pointerHeight: number;
  /** The dock height that shows all rows of the open shelf. */
  readonly allRowsHeight: number;
  readonly columnHeight: number;
  /** The limit when the drag started. */
  readonly startHeightFraction: number;
}): number {
  const pointerHeightFraction = clampForkShelfDockHeightFraction(
    input.pointerHeight / input.columnHeight,
  );
  if (input.pointerHeight < input.allRowsHeight) return pointerHeightFraction;
  return Math.max(pointerHeightFraction, input.startHeightFraction);
}

/** A shelf header found in the list, with the nodes that follow it. */
export interface ForkShelfDockShelfNodes<Node, Header> {
  readonly header: Header;
  readonly rows: readonly Node[];
}

export interface ForkShelfDockPartition<Node, Header> {
  /** The nodes that stay in the thread list: everything before the first shelf header. */
  readonly listNodes: readonly Node[];
  /** The shelves in list order. Empty when the list has no shelf header. */
  readonly shelves: readonly ForkShelfDockShelfNodes<Node, Header>[];
}

/**
 * Split the flat sidebar list into the thread list and the dock shelves. `readHeader` returns
 * the header data of a shelf header node, else null. Each node after a shelf header belongs to
 * that shelf. With no shelf header, all nodes stay in the list: the upstream layout.
 */
export function partitionForkShelfDockNodes<Node, Header>(
  nodes: readonly Node[],
  readHeader: (node: Node) => Header | null,
): ForkShelfDockPartition<Node, Header> {
  const listNodes: Node[] = [];
  const shelves: { header: Header; rows: Node[] }[] = [];
  for (const node of nodes) {
    const header = readHeader(node);
    if (header !== null) {
      shelves.push({ header, rows: [] });
      continue;
    }
    const currentShelf = shelves.at(-1);
    if (currentShelf === undefined) listNodes.push(node);
    else currentShelf.rows.push(node);
  }
  return { listNodes, shelves };
}
