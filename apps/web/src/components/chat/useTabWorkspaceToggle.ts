import { useEffect, useEffectEvent } from "react";

import { isElementOfAnyWindow, useOwnerWindow } from "../../lib/ownerWindow";
import type { BranchToolbarHandle } from "../BranchToolbar";

const COMPOSER_EDITOR_SELECTOR = "[data-composer-rich-text]";

/** A Tab press with no modifier, not held down and not part of an IME composition. */
function isPlainTabPress(event: KeyboardEvent): boolean {
  return (
    event.key === "Tab" &&
    !event.shiftKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.repeat &&
    !event.isComposing
  );
}

/**
 * Fork: Tab in the composer steps the workspace choice of a new thread, and focus stays put.
 * Tab is untouched where the workspace cannot change, such as a thread with messages, and
 * where the composer uses it, such as an open command menu.
 */
export function useTabWorkspaceToggle(input: {
  readonly enabled: boolean;
  readonly branchToolbarRef: { readonly current: BranchToolbarHandle | null };
}): void {
  const view = useOwnerWindow();

  // A Tab that reaches the window unhandled would only move focus: the composer did not use it.
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!input.enabled || event.defaultPrevented || !isPlainTabPress(event)) return;
    const editor = isElementOfAnyWindow(event.target)
      ? event.target.closest(COMPOSER_EDITOR_SELECTOR)
      : null;
    if (editor === null || editor.closest("[data-side-chat-pane]") !== null) return;
    if (input.branchToolbarRef.current?.toggleWorkspaceMode()) event.preventDefault();
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- attaches a window key listener that runs after the composer's own Tab handling
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    view.addEventListener("keydown", onKeyDown);
    return () => view.removeEventListener("keydown", onKeyDown);
  }, [view]);
}
