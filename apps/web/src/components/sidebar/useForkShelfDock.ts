import type { SortingStrategy } from "@dnd-kit/sortable";
import * as Schema from "effect/Schema";

import { useLocalStorage } from "~/hooks/useLocalStorage";

import type { SidebarListItem } from "../Sidebar.logic";
import { keepForkShelfDockRowsStill } from "./ForkShelfDock.drag";
import {
  FORK_SHELF_DOCK_SHELVES,
  keepForkShelfDockOpenShelfRows,
  resolveForkShelfDockOpenShelf,
  type ForkShelfDockShelf,
  type ForkShelfDockShelfRows,
} from "./ForkShelfDock.logic";
import { useForkShelfDockEnabled } from "./useForkShelfDockEnabled";

const OPEN_SHELF_STORAGE_KEY = "t3code:fork:sidebar:shelf-dock:open-shelf";
const HEIGHT_FRACTION_STORAGE_KEY = "t3code:fork:sidebar:shelf-dock:height-fraction";

const OpenShelf = Schema.NullOr(Schema.Literals(FORK_SHELF_DOCK_SHELVES));
const HeightFraction = Schema.NullOr(Schema.Number);

/** The expanded state of one shelf and its setter, as the upstream sidebar keeps it. */
type ShelfExpandedState = [
  expanded: boolean,
  setExpanded: (expanded: boolean | ((expanded: boolean) => boolean)) => void,
];

/** Read and write the shelf that the dock shows open. Null means that all shelves are closed. */
export function useForkShelfDockOpenShelf() {
  return useLocalStorage(OPEN_SHELF_STORAGE_KEY, null, OpenShelf);
}

/**
 * Give one shelf its expanded state. With the dock off, this is `upstreamState`. With the dock
 * on, the dock keeps one open shelf for all three, so a shelf that expands collapses the others.
 * The upstream state stays as it was, and it returns when the dock goes off.
 */
export function useForkShelfDockShelfExpanded(
  shelf: ForkShelfDockShelf,
  upstreamState: ShelfExpandedState,
): ShelfExpandedState {
  const dockEnabled = useForkShelfDockEnabled();
  const [openShelf, setOpenShelf] = useForkShelfDockOpenShelf();
  if (!dockEnabled) return upstreamState;
  const setExpanded: ShelfExpandedState[1] = (nextExpanded) =>
    setOpenShelf((currentOpenShelf) =>
      resolveForkShelfDockOpenShelf(
        currentOpenShelf,
        shelf,
        typeof nextExpanded === "function"
          ? nextExpanded(currentOpenShelf === shelf)
          : nextExpanded,
      ),
    );
  return [openShelf === shelf, setExpanded];
}

/**
 * Adapt the upstream shelf rows to the dock. With the dock off, this returns `shelfRows`. With
 * the dock on, only the open shelf keeps its rows.
 */
export function useForkShelfDockShelfRows<ShelfRows extends ForkShelfDockShelfRows>(
  shelfRows: ShelfRows,
): ShelfRows {
  const dockEnabled = useForkShelfDockEnabled();
  const [openShelf] = useForkShelfDockOpenShelf();
  return dockEnabled ? keepForkShelfDockOpenShelfRows(shelfRows, openShelf) : shelfRows;
}

/**
 * Read and write the dock height that the user set with the resize handle, as a part of the
 * sidebar column height. A shelf with rows opens at this height, also when its rows are fewer.
 * Null means that the dock is as tall as its rows, up to the default limit.
 */
export function useForkShelfDockHeightFraction() {
  return useLocalStorage(HEIGHT_FRACTION_STORAGE_KEY, null, HeightFraction);
}

/**
 * Adapt the upstream sorting strategy to the dock. With the dock off, this returns `strategy`.
 * With the dock on, it returns a strategy that keeps the dock rows still.
 */
export function useForkShelfDockSortingStrategy(
  strategy: SortingStrategy,
  items: readonly SidebarListItem[],
): SortingStrategy {
  const dockEnabled = useForkShelfDockEnabled();
  return dockEnabled ? keepForkShelfDockRowsStill(strategy, items) : strategy;
}
