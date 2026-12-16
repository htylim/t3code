import { describe, expect, it } from "vite-plus/test";

import type { ContextMenuItem } from "@t3tools/contracts";

import {
  buildSidebarThreadMenuItems,
  buildThreadActionMenuItems,
  type ThreadActionMenuState,
} from "./threadActionMenu.logic";

const baseState: ThreadActionMenuState = {
  canOperate: true,
  branch: null,
  isPinned: false,
  isSettled: false,
  autoSettleEnabled: true,
  isSnoozed: false,
  canSnoozeNow: true,
  isRegeneratingTitle: false,
  isRunning: false,
  hasCompletedRun: true,
  supports: {
    settlement: true,
    autoSettleOptOut: true,
    snooze: true,
    pinning: true,
    titleRegeneration: true,
  },
  snoozePresets: [
    { id: "hour", label: "In 1 hour", whenLabel: "3:00 PM", snoozedUntil: "2026-08-07T15:00:00Z" },
  ],
};

/** Read visible top-level action identifiers for workspace menu assertions. */
function ids(state: ThreadActionMenuState): string[] {
  return buildThreadActionMenuItems(state).map((action) => action.id);
}

describe("buildThreadActionMenuItems", () => {
  it("offers the file manager item above the copy actions only when the caller supplies its label", () => {
    expect(ids(baseState)).not.toContain("reveal-in-file-manager");
    const items = buildThreadActionMenuItems({
      ...baseState,
      revealInFileManagerLabel: "Reveal in Finder",
    });
    const revealIndex = items.findIndex((action) => action.id === "reveal-in-file-manager");
    expect(items[revealIndex]).toMatchObject({ label: "Reveal in Finder", separatorBefore: true });
    expect(items[revealIndex + 1]).toMatchObject({ id: "copy-thread", separatorBefore: false });
  });

  it("offers workspace editing for local and worktree threads directly below thread renaming", () => {
    expect(ids(baseState)).toContain("edit-workspace");
    expect(ids({ ...baseState, canEditWorkspace: false })).not.toContain("edit-workspace");
    const items = buildThreadActionMenuItems({ ...baseState, canEditWorkspace: true });
    const renameIndex = items.findIndex((action) => action.id === "rename");
    expect(items[renameIndex + 1]).toMatchObject({
      id: "edit-workspace",
      label: "Edit workspace",
      icon: items[renameIndex]?.icon,
    });
    expect(
      buildThreadActionMenuItems({ ...baseState, canEditWorkspace: true, canOperate: false }).find(
        (action) => action.id === "edit-workspace",
      )?.disabled,
    ).toBe(true);
  });

  it.each([false, true])(
    "disables both lifecycle directions without permission (reversed: %s)",
    (reversed) => {
      const items = buildThreadActionMenuItems({
        ...baseState,
        canOperate: false,
        isPinned: reversed,
        isSettled: reversed,
        isSnoozed: reversed,
      });
      const expected = reversed
        ? [
            "unpin",
            "unsettle",
            "unsnooze",
            "rename",
            "edit-workspace",
            "regenerate-title",
            "auto-settle",
            "archive",
            "delete",
          ]
        : [
            "pin",
            "settle",
            "snooze",
            "rename",
            "edit-workspace",
            "regenerate-title",
            "auto-settle",
            "archive",
            "delete",
          ];
      expect(items.filter((item) => item.disabled).map((item) => item.id)).toEqual(expected);
      expect(
        items.find((item) => item.id === "snooze")?.children?.every((child) => child.disabled) ??
          true,
      ).toBe(true);
    },
  );

  it("disables archive, moving and turning into a project while the thread is running", () => {
    const items = buildThreadActionMenuItems({
      ...baseState,
      isRunning: true,
      canTurnIntoProject: true,
      canContinueElsewhere: true,
    });
    expect(items.find((item) => item.id === "archive")?.disabled).toBe(true);
    expect(items.find((item) => item.id === "turn-into-project")?.disabled).toBe(true);
    expect(items.find((item) => item.id === "continue-elsewhere")?.disabled).toBe(true);
  });
});

it("offers a local notification toggle only when the caller supplies its state", () => {
  expect(ids(baseState)).not.toContain("notify-me");
  for (const notifyMe of [false, true]) {
    expect(
      buildThreadActionMenuItems({ ...baseState, canOperate: false, notifyMe }).find(
        (action) => action.id === "notify-me",
      ),
    ).toEqual({
      id: "notify-me",
      label: notifyMe ? "Stop notifying me" : "Notify me",
      icon: notifyMe ? "bell-off" : "bell",
    });
  }
});
describe("buildSidebarThreadMenuItems", () => {
  it("keeps guest sharing, copying and triage open to read-only clients", () => {
    const items = buildSidebarThreadMenuItems({
      ...baseState,
      canOperate: false,
      canTriage: true,
      grouped: false,
      branch: "main",
      canShareWithGuest: true,
      canContinueElsewhere: true,
      canMoveWorkspace: true,
      confirmsDelete: true,
    });
    const disabled = (list: ReadonlyArray<ContextMenuItem>): string[] =>
      list.flatMap((item) => [
        ...(item.disabled ? [item.id] : []),
        ...disabled(item.children ?? []),
      ]);
    expect(disabled(items)).toEqual([
      "pin",
      "rename",
      "regenerate-title",
      "organize",
      "group",
      "move-workspace",
      "continue-elsewhere",
      "archive",
      "delete",
    ]);
  });
});
