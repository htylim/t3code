import type { SortingStrategy } from "@dnd-kit/sortable";
import * as Schema from "effect/Schema";
import { useLayoutEffect } from "react";
import { create } from "zustand";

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

const OpenShelf = Schema.NullOr(Schema.Literals(FORK_SHELF_DOCK_SHELVES));

/**
 * The dock height that the user set, as a part of the sidebar column height. Null means that the
 * dock is as tall as its rows, up to the default limit. It is a store and not component state,
 * because the sidebar unmounts on the Settings route while its shelf stays open.
 */
const useHeightFractionStore = create<{ heightFraction: number | null }>(() => ({
  heightFraction: null,
}));

/** Set the dock height for as long as the dock stays open. Null goes back to the default. */
export function setForkShelfDockHeightFraction(heightFraction: number | null): void {
  useHeightFractionStore.setState({ heightFraction });
}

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

/** Read the dock height that the user set with the resize handle, or null for the default. */
export function useForkShelfDockHeightFraction(): number | null {
  return useHeightFractionStore((state) => state.heightFraction);
}

/**
 * Forget the height that the user set when the dock closes, so the next shelf opens at the
 * default height. A change from one shelf to another keeps the height.
 */
export function useForkShelfDockHeightResetOnClose(dockClosed: boolean): void {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- The dock also closes without a click here: another window closes the shelf, or the open shelf loses its tab.
  useLayoutEffect(() => {
    if (dockClosed) setForkShelfDockHeightFraction(null);
  }, [dockClosed]);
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
