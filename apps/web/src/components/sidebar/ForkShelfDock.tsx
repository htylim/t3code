import { useGT } from "gt-react";
import {
  Children,
  isValidElement,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";

import { installSidebarTree } from "~/lib/sidebarTree";
import { cn } from "~/lib/utils";

import { createSidebarListMotion } from "../Sidebar.motion";
import { ScrollArea } from "../ui/scroll-area";
import {
  clampForkShelfDockHeightFraction,
  FORK_SHELF_DOCK_DEFAULT_HEIGHT_FRACTION,
  FORK_SHELF_DOCK_HEIGHT_FRACTION_STEP,
  FORK_SHELF_DOCK_MAX_HEIGHT_FRACTION,
  FORK_SHELF_DOCK_MIN_HEIGHT_FRACTION,
  FORK_SHELF_DOCK_SHELVES,
  partitionForkShelfDockNodes,
  resolveForkShelfDockOpenShelf,
  type ForkShelfDockShelf,
  type ForkShelfDockShelfNodes,
} from "./ForkShelfDock.logic";
import { SidebarSectionHeader, SortableSidebarMarker } from "./SidebarListMarkers";
import {
  setForkShelfDockHeightFraction,
  useForkShelfDockHeightFraction,
  useForkShelfDockHeightResetOnClose,
  useForkShelfDockOpenShelf,
} from "./useForkShelfDock";
import { useForkShelfDockEnabled } from "./useForkShelfDockEnabled";

type ShelfHeaderProps = ComponentProps<typeof SidebarSectionHeader>;
/** The upstream header props that the tab shows, and the two it drops: the dock has no tray. */
type HandledShelfHeaderProp =
  | "marker"
  | "label"
  | "count"
  | "toggle"
  | "dragging"
  | "isDropTarget"
  | "shelfTrayEdge"
  | "className";
/**
 * A shelf header that the dock can show as a tab. When upstream adds a header prop, this type
 * is `never` and `readShelfHeader` does not compile. Then show the prop on the tab, or add it
 * to `HandledShelfHeaderProp`.
 */
type ShelfHeaderElement = [Exclude<keyof ShelfHeaderProps, HandledShelfHeaderProp>] extends [never]
  ? ReactElement<ShelfHeaderProps>
  : never;
/** Scroll the sidebar to the row of the open thread. A tab can stand in for that row. */
type RevealOpenThread = (row: HTMLElement, threadKey: string) => (() => void) | undefined;
type ShelfNodes = ForkShelfDockShelfNodes<ReactNode, ShelfHeaderElement>;

const SHELF_BY_HEADER_MARKER = {
  "working-header": "working",
  "snoozed-header": "snoozed",
  "settled-header": "settled",
} as const satisfies Record<ShelfHeaderProps["marker"], ForkShelfDockShelf>;

const DOCK_SELECTOR = '[data-slot="sidebar-shelf-dock"]';
/** The pointer travel that starts a resize. A click that moves less does not set a height. */
const RESIZE_START_DISTANCE_PX = 3;
const NO_SHELF_ROWS: readonly ReactNode[] = [];
const SIDEBAR_ROW_SELECTOR = "[data-sidebar-row]";
/** A tab is as wide as its text plus an equal part of the free space, so a long label is not cut. */
const SHELF_TAB_ITEM_CLASS = "min-w-0 flex-auto";
/** The dock reads its height limit from this property. See `.sidebar-shelf-dock` in index.css. */
const HEIGHT_FRACTION_PROPERTY = "--sidebar-shelf-dock-height-fraction";

/** Return the shelf header element when a list child is one, else null. */
function readShelfHeader(node: ReactNode): ShelfHeaderElement | null {
  return isValidElement<ShelfHeaderProps>(node) && node.type === SidebarSectionHeader ? node : null;
}

function reactKeyOf(node: ReactNode): string {
  return isValidElement(node) ? String(node.key) : "";
}

type ShelfTabDropHint = "none" | "available" | "target";

/** Resolve how a tab shows that a dragged thread can drop on it. Only Settled takes drops. */
function resolveShelfTabDropHint(header: ShelfHeaderProps | undefined): ShelfTabDropHint {
  if (header?.isDropTarget) return "target";
  return header?.dragging ? "available" : "none";
}

/**
 * Hold the dock between the thread list and the sidebar footer. `ForkShelfDockList` renders the
 * dock into this element through a portal. With the dock off, the slot renders nothing.
 */
export function ForkShelfDockSlot({ ref }: { ref: Ref<HTMLDivElement> }) {
  const dockEnabled = useForkShelfDockEnabled();
  const heightFraction = useForkShelfDockHeightFraction();
  if (!dockEnabled) return null;
  return (
    <div
      ref={ref}
      data-slot="sidebar-shelf-dock"
      data-height-set={heightFraction === null ? undefined : ""}
      className="sidebar-shelf-dock flex min-h-0 shrink-0 flex-col"
      style={
        {
          [HEIGHT_FRACTION_PROPERTY]: clampForkShelfDockHeightFraction(
            heightFraction ?? FORK_SHELF_DOCK_DEFAULT_HEIGHT_FRACTION,
          ),
        } as CSSProperties
      }
    />
  );
}

/**
 * Render the sidebar thread list. With the dock on, the children from the first shelf header on
 * render in `dockSlot` (the `ForkShelfDockSlot` element), so the dock rows stay the elements
 * that the upstream sidebar made. Without a Working shelf, the dock has no Working tab.
 */
export function ForkShelfDockList({
  dockSlot,
  openThreadKey,
  openThreadSection,
  revealOpenThread,
  workingShelfEnabled,
  actionSweepActive,
  children,
  ...listProps
}: ComponentProps<"ul"> & {
  dockSlot: HTMLElement | null;
  openThreadKey: string | null;
  openThreadSection: string | undefined;
  revealOpenThread: RevealOpenThread;
  workingShelfEnabled: boolean;
  actionSweepActive: boolean;
}) {
  const dockEnabled = useForkShelfDockEnabled();
  if (!dockEnabled) return <ul {...listProps}>{children}</ul>;
  const { listNodes, shelves } = partitionForkShelfDockNodes(
    Children.toArray(children),
    readShelfHeader,
  );
  return (
    <>
      <ul {...listProps}>{listNodes}</ul>
      {dockSlot !== null && shelves.length > 0
        ? createPortal(
            <ForkShelfDockPanel
              shelves={shelves}
              openThreadKey={openThreadKey}
              openThreadSection={openThreadSection}
              revealOpenThread={revealOpenThread}
              workingShelfEnabled={workingShelfEnabled}
              actionSweepActive={actionSweepActive}
            />,
            dockSlot,
          )
        : null}
    </>
  );
}

/** Tell if arrow keys can move focus to this sidebar row. Mirrors the rule of the sidebar tree. */
function isNavigableSidebarRow(sidebar: Element, row: HTMLElement): boolean {
  const hiddenAncestor = row.closest('[hidden], [inert], [aria-hidden="true"]');
  return (!hiddenAncestor || !sidebar.contains(hiddenAncestor)) && !row.matches(":disabled");
}

/**
 * Install keyboard navigation on the dock and return its cleanup. The thread list and the dock
 * each have a sidebar tree. This also lets ArrowDown and ArrowUp cross between them, as they do
 * in the flat upstream list.
 */
function attachForkShelfDockTree(dockRoot: HTMLDivElement): () => void {
  const detachTree = installSidebarTree(dockRoot);
  // The parent of the dock holds the thread list too, in the desktop sidebar and in the sheet.
  const sidebar = dockRoot.closest(DOCK_SELECTOR)?.parentElement ?? null;
  if (sidebar === null) return detachTree;
  const onKeyDown = (event: Event) => {
    if (!(event instanceof KeyboardEvent) || event.defaultPrevented || event.isComposing) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const row = event.target;
    if (!(row instanceof HTMLElement) || !row.matches(SIDEBAR_ROW_SELECTOR)) return;
    const rows = Array.from(sidebar.querySelectorAll<HTMLElement>(SIDEBAR_ROW_SELECTOR)).filter(
      (candidate) => isNavigableSidebarRow(sidebar, candidate),
    );
    const rowIndex = rows.indexOf(row);
    if (rowIndex < 0) return;
    const neighbor = rows[rowIndex + (event.key === "ArrowDown" ? 1 : -1)];
    // Inside one region, that region's tree moves the focus.
    if (neighbor === undefined || dockRoot.contains(neighbor) === dockRoot.contains(row)) return;
    event.preventDefault();
    event.stopPropagation();
    neighbor.scrollIntoView({ block: "nearest" });
    neighbor.focus({ preventScroll: true });
  };
  // Capture on the common ancestor runs before the capture listener of each tree.
  sidebar.addEventListener("keydown", onKeyDown, true);
  return () => {
    sidebar.removeEventListener("keydown", onKeyDown, true);
    detachTree();
  };
}

/**
 * Render the open shelf drawer and the row of shelf tabs. Each tab opens its shelf, also a
 * shelf with no thread. The open thread has no row while its shelf is closed, so the tab of
 * that shelf takes the reveal of the open thread.
 */
function ForkShelfDockPanel({
  shelves,
  openThreadKey,
  openThreadSection,
  revealOpenThread,
  workingShelfEnabled,
  actionSweepActive,
}: {
  shelves: readonly ShelfNodes[];
  openThreadKey: string | null;
  openThreadSection: string | undefined;
  revealOpenThread: RevealOpenThread;
  workingShelfEnabled: boolean;
  actionSweepActive: boolean;
}) {
  const gt = useGT();
  const [storedOpenShelf, setOpenShelf] = useForkShelfDockOpenShelf();
  const revealOpenThreadTab = (tab: HTMLButtonElement) =>
    openThreadKey === null ? undefined : revealOpenThread(tab, openThreadKey);
  // Upstream gives Working and Snoozed no header while they have no thread. For those, the dock
  // supplies the label and opens the shelf from its own state.
  const shelfLabels: Record<ForkShelfDockShelf, string> = {
    working: gt({ context: "sidebar section" })`Working`,
    snoozed: gt({ context: "sidebar section" })`Snoozed`,
    settled: gt({ context: "sidebar section" })`Settled`,
  };
  const toggleShelf = (shelf: ForkShelfDockShelf) =>
    setOpenShelf((currentOpenShelf) =>
      resolveForkShelfDockOpenShelf(currentOpenShelf, shelf, currentOpenShelf !== shelf),
    );
  const emptyShelfMessages: Record<ForkShelfDockShelf, string> = {
    working: gt`No working threads`,
    snoozed: gt`No snoozed threads`,
    settled: gt`No settled threads`,
  };
  const shelfNodesByShelf = new Map(
    shelves.map((shelfNodes) => [
      SHELF_BY_HEADER_MARKER[shelfNodes.header.props.marker],
      shelfNodes,
    ]),
  );
  const tabShelves = FORK_SHELF_DOCK_SHELVES.filter(
    (shelf) => shelf !== "working" || workingShelfEnabled,
  );
  // The saved open shelf can be one that has no tab now.
  const openShelf = tabShelves.find((shelf) => shelf === storedOpenShelf) ?? null;
  useForkShelfDockHeightResetOnClose(openShelf === null);
  const openShelfNodes = openShelf === null ? undefined : shelfNodesByShelf.get(openShelf);
  const openShelfHeader = openShelfNodes?.header.props;
  return (
    <div ref={attachForkShelfDockTree} className="flex min-h-0 grow flex-col">
      {openShelf === null ? null : (
        <ForkShelfDockDrawer
          key={openShelf}
          shelf={openShelf}
          label={openShelfHeader?.label ?? shelfLabels[openShelf]}
          rows={openShelfNodes?.rows ?? NO_SHELF_ROWS}
          emptyMessage={(openShelfHeader?.count ?? 0) === 0 ? emptyShelfMessages[openShelf] : null}
          dropHintShown={openShelfHeader?.dragging === true}
          actionSweepActive={actionSweepActive}
        />
      )}
      <ul
        role="presentation"
        data-slot="sidebar-shelf-dock-tabs"
        className={cn(
          "flex shrink-0 gap-0.5 px-2 pb-1",
          openShelf === null && "border-t border-sidebar-border pt-1.5",
        )}
      >
        {tabShelves.map((shelf) => {
          const header = shelfNodesByShelf.get(shelf)?.header.props;
          // The row of the open thread is not on screen while its shelf is closed.
          const hidesOpenThread = openThreadSection === shelf && shelf !== openShelf;
          const tabButton = (
            <ForkShelfDockTabButton
              shelf={shelf}
              label={header?.label ?? shelfLabels[shelf]}
              count={header?.count ?? 0}
              selected={shelf === openShelf}
              tabRef={hidesOpenThread ? revealOpenThreadTab : undefined}
              hangsFromDrawer={openShelf !== null}
              dropHint={resolveShelfTabDropHint(header)}
              onToggle={header?.toggle.onToggle ?? (() => toggleShelf(shelf))}
            />
          );
          return header === undefined ? (
            <li key={shelf} className={cn(SHELF_TAB_ITEM_CLASS, "list-none")}>
              {tabButton}
            </li>
          ) : (
            // The upstream marker id keeps the tab a drop target for the drag context.
            <SortableSidebarMarker
              key={shelf}
              marker={header.marker}
              data-testid={`sidebar-${header.marker}`}
              className={SHELF_TAB_ITEM_CLASS}
            >
              {tabButton}
            </SortableSidebarMarker>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Render one shelf tab. It keeps the row id, the test id and `aria-expanded` of the upstream
 * shelf header, so keyboard navigation and tests find it the same way. A count of zero dims the
 * closed tab.
 */
function ForkShelfDockTabButton({
  shelf,
  label,
  count,
  selected,
  tabRef,
  hangsFromDrawer,
  dropHint,
  onToggle,
}: {
  shelf: ForkShelfDockShelf;
  label: string;
  count: number;
  selected: boolean;
  tabRef: Ref<HTMLButtonElement> | undefined;
  hangsFromDrawer: boolean;
  dropHint: ShelfTabDropHint;
  onToggle: () => void;
}) {
  return (
    <button
      ref={tabRef}
      type="button"
      data-slot="sidebar-shelf-dock-tab"
      data-shelf={shelf}
      data-state={selected ? "open" : "closed"}
      data-sidebar-row={`shelf:${shelf}`}
      data-testid={`sidebar-${shelf}-shelf-toggle`}
      aria-expanded={selected}
      onClick={onToggle}
      className={cn(
        "flex h-8 w-full min-w-0 cursor-pointer items-center justify-center gap-1.5 border border-transparent px-1 text-xs font-medium text-sidebar-muted-foreground outline-none hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
        hangsFromDrawer ? "rounded-b-lg" : "rounded-lg",
        selected && "bg-(--sidebar-shelf-tray) font-semibold text-sidebar-foreground",
        count === 0 &&
          !selected &&
          dropHint === "none" &&
          "opacity-40 hover:opacity-100 focus-visible:opacity-100",
        dropHint === "available" &&
          "border-dashed border-sidebar-foreground/25 text-sidebar-foreground/80",
        dropHint === "target" && "border-dashed border-primary/40 bg-primary/5 text-primary",
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      {count > 0 ? (
        <span className="font-normal tabular-nums text-sidebar-muted-foreground">{count}</span>
      ) : null}
    </button>
  );
}

/**
 * Render the rows of the open shelf in a panel above the tabs. With no height set, the panel is
 * as tall as its rows, up to the default limit. With a height set, the panel fills that height.
 * Past the height it scrolls. A shelf with no thread shows `emptyMessage`. `dropHintShown` hides
 * it while the upstream Settled drop hint is in its place.
 */
function ForkShelfDockDrawer({
  shelf,
  label,
  rows,
  emptyMessage,
  dropHintShown,
  actionSweepActive,
}: {
  shelf: ForkShelfDockShelf;
  label: string;
  rows: readonly ReactNode[];
  emptyMessage: string | null;
  dropHintShown: boolean;
  actionSweepActive: boolean;
}) {
  const listMotionRef = useRef<ReturnType<typeof createSidebarListMotion> | null>(null);
  const attachDrawerList = (drawerList: HTMLUListElement) => {
    const listMotion = createSidebarListMotion(drawerList);
    listMotion.update(false);
    listMotionRef.current = listMotion;
    return () => {
      listMotion.dispose();
      if (listMotionRef.current === listMotion) listMotionRef.current = null;
    };
  };
  const rowsLayoutKey = rows.map(reactKeyOf).join("\n");
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- updates the drawer list motion after each commit that changes its rows
  useLayoutEffect(() => {
    listMotionRef.current?.update(true);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Only a change of the row order moves rows, so only that needs layout reads.
  }, [rowsLayoutKey]);
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="sidebar-shelf-dock-drawer"
      data-shelf={shelf}
      className="sidebar-shelf-dock-drawer relative flex min-h-0 grow flex-col"
    >
      {emptyMessage === null ? <ForkShelfDockResizeHandle /> : null}
      <ScrollArea
        hideScrollbars
        scrollFade
        scrollFadePadding={false}
        observeContent
        // Rows provide keyboard access, as in the thread list.
        viewportTabIndex={-1}
        className="flex h-auto min-h-0 flex-col"
      >
        <ul
          ref={attachDrawerList}
          role="presentation"
          data-slot="sidebar-shelf-dock-list"
          className={cn(
            "relative flex flex-col gap-px px-(--sidebar-content-inset) pt-1.5 pb-1",
            // The rows ignore the pointer during an action sweep, as they do in the thread list.
            actionSweepActive && "**:pointer-events-none",
          )}
        >
          {rows}
          {emptyMessage === null ? null : (
            <li
              data-slot="sidebar-shelf-dock-empty"
              className={cn(
                "flex min-h-9 list-none items-center justify-center px-2.5 py-2 text-center text-xs text-balance text-sidebar-muted-foreground",
                dropHintShown && "invisible",
              )}
            >
              {emptyMessage}
            </li>
          )}
        </ul>
      </ScrollArea>
    </div>
  );
}

/** Measure the dock that holds the resize handle, and the sidebar column that holds the dock. */
function measureForkShelfDock(resizeHandle: HTMLElement) {
  const dock = resizeHandle.closest<HTMLElement>(DOCK_SELECTOR);
  const columnHeight = dock?.parentElement?.getBoundingClientRect().height ?? 0;
  if (!dock || columnHeight <= 0) return null;
  return { dock, dockHeight: dock.getBoundingClientRect().height, columnHeight };
}

/**
 * Render the handle on the top edge of the drawer that sets the dock height: a part of the
 * sidebar column height. A drag or an arrow key starts from the height on screen, and the dock
 * can be taller than its rows. The height stays until the dock closes. A double click or Enter
 * restores the default: as tall as the rows.
 */
function ForkShelfDockResizeHandle() {
  const gt = useGT();
  const heightFraction = useForkShelfDockHeightFraction();
  const dragRef = useRef<{
    pointerId: number;
    startPointerY: number;
    startDockHeight: number;
    /** Null until the pointer moves far enough to start the resize. */
    heightFraction: number | null;
  } | null>(null);
  const effectiveHeightFraction = clampForkShelfDockHeightFraction(
    heightFraction ?? FORK_SHELF_DOCK_DEFAULT_HEIGHT_FRACTION,
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || dragRef.current !== null) return;
    const measured = measureForkShelfDock(event.currentTarget);
    if (measured === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startPointerY: event.clientY,
      startDockHeight: measured.dockHeight,
      heightFraction: null,
    };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    const pointerTravelUp = drag.startPointerY - event.clientY;
    const resizeStarted =
      drag.heightFraction !== null || Math.abs(pointerTravelUp) >= RESIZE_START_DISTANCE_PX;
    const measured = resizeStarted ? measureForkShelfDock(event.currentTarget) : null;
    if (measured === null) return;
    const { dock, columnHeight } = measured;
    drag.heightFraction = clampForkShelfDockHeightFraction(
      (drag.startDockHeight + pointerTravelUp) / columnHeight,
    );
    dock.style.setProperty(HEIGHT_FRACTION_PROPERTY, String(drag.heightFraction));
    // React sets this attribute only after the release sets the height. The drag needs it now.
    dock.setAttribute("data-height-set", "");
  };
  const onLostPointerCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (drag.heightFraction !== null) setForkShelfDockHeightFraction(drag.heightFraction);
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const measured = measureForkShelfDock(event.currentTarget);
    if (measured === null) return;
    const shownHeightFraction = measured.dockHeight / measured.columnHeight;
    let nextHeightFraction: number | null;
    switch (event.key) {
      case "ArrowUp":
        nextHeightFraction = clampForkShelfDockHeightFraction(
          shownHeightFraction + FORK_SHELF_DOCK_HEIGHT_FRACTION_STEP,
        );
        break;
      case "ArrowDown":
        nextHeightFraction = clampForkShelfDockHeightFraction(
          shownHeightFraction - FORK_SHELF_DOCK_HEIGHT_FRACTION_STEP,
        );
        break;
      case "Home":
        nextHeightFraction = FORK_SHELF_DOCK_MIN_HEIGHT_FRACTION;
        break;
      case "End":
        nextHeightFraction = FORK_SHELF_DOCK_MAX_HEIGHT_FRACTION;
        break;
      case "Enter":
        nextHeightFraction = null;
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    setForkShelfDockHeightFraction(nextHeightFraction);
  };
  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={gt`Resize shelf panel`}
      aria-valuemin={Math.round(FORK_SHELF_DOCK_MIN_HEIGHT_FRACTION * 100)}
      aria-valuemax={Math.round(FORK_SHELF_DOCK_MAX_HEIGHT_FRACTION * 100)}
      aria-valuenow={Math.round(effectiveHeightFraction * 100)}
      tabIndex={0}
      data-slot="sidebar-shelf-dock-resize-handle"
      className="group/shelf-dock-resize absolute inset-x-0 -top-1.5 z-10 flex h-3 cursor-row-resize touch-none items-center justify-center outline-none select-none any-pointer-coarse:-top-2.5 any-pointer-coarse:h-5"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onLostPointerCapture={onLostPointerCapture}
      onDoubleClick={() => setForkShelfDockHeightFraction(null)}
      onKeyDown={onKeyDown}
    >
      <span
        aria-hidden
        className="h-0.75 w-8 rounded-full bg-sidebar-foreground/30 opacity-0 transition-opacity group-hover/shelf-dock-resize:opacity-100 group-focus-visible/shelf-dock-resize:bg-primary group-focus-visible/shelf-dock-resize:opacity-100 group-active/shelf-dock-resize:opacity-100"
      />
    </div>
  );
}
