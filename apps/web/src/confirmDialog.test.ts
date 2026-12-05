import { beforeEach, describe, expect, it } from "vite-plus/test";

import {
  completeConfirmDialogClose,
  readConfirmDialogState,
  requestConfirmDialog,
  resetConfirmDialogForTests,
  respondToConfirmDialog,
  subscribeConfirmDialogHost,
} from "./confirmDialog";

const mountHost = () => subscribeConfirmDialogHost(() => {});

function requireConfirmation(confirmation: Promise<boolean> | undefined): Promise<boolean> {
  if (!confirmation) {
    throw new Error("Expected a registered confirmation host.");
  }
  return confirmation;
}

describe("confirm dialog coordinator", () => {
  beforeEach(() => {
    resetConfirmDialogForTests();
  });

  it("serializes concurrent confirmations", async () => {
    const unregister = mountHost();
    const first = requireConfirmation(
      requestConfirmDialog("Delete the project?", { initialFocus: "confirm" }),
    );
    const second = requireConfirmation(requestConfirmDialog("Delete the worktree too?"));

    respondToConfirmDialog(false);
    await expect(first).resolves.toBe(false);
    expect(readConfirmDialogState()).toEqual({
      status: "closing",
      message: "Delete the project?",
      variant: "default",
      initialFocus: "confirm",
    });

    completeConfirmDialogClose();
    expect(readConfirmDialogState()).toEqual({
      status: "confirming",
      message: "Delete the worktree too?",
      variant: "default",
    });

    respondToConfirmDialog(true);
    await expect(second).resolves.toBe(true);
    completeConfirmDialogClose();
    expect(readConfirmDialogState()).toEqual({ status: "idle" });
    unregister();
  });

  it("preserves force-removal copy while queued behind the first confirmation", async () => {
    const unregister = mountHost();
    const worktrees = [
      { key: "local:review", name: "review", path: "/trees/review", warning: "Tracked edit" },
    ];
    const initial = requireConfirmation(requestConfirmDialog("Remove worktree?"));
    respondToConfirmDialog(true);
    await expect(initial).resolves.toBe(true);
    const forced = requireConfirmation(
      requestConfirmDialog("Remove worktree?", {
        variant: "destructive",
        confirmLabel: "Force remove",
        details: ["1 uncommitted file"],
        worktrees,
      }),
    );
    completeConfirmDialogClose();
    expect(readConfirmDialogState()).toEqual({
      status: "confirming",
      message: "Remove worktree?",
      variant: "destructive",
      confirmLabel: "Force remove",
      details: ["1 uncommitted file"],
      worktrees,
    });
    respondToConfirmDialog(false);
    await expect(forced).resolves.toBe(false);
    expect(readConfirmDialogState()).toMatchObject({ status: "closing", worktrees });
    unregister();
  });
});
