import type { ContextMenuItem } from "@t3tools/contracts/ipc";
import { describe, expect, it } from "vite-plus/test";

import { withPostponeThreadMenu } from "./Sidebar.postpone";

const menu: ContextMenuItem<"settle" | "snooze" | "rename">[] = [
  { id: "settle", label: "Settle thread" },
  { id: "snooze", label: "Snooze" },
  { id: "rename", label: "Rename" },
];

describe("withPostponeThreadMenu", () => {
  it("adds Postpone just before Snooze", () => {
    expect(withPostponeThreadMenu(menu, { postponableCount: 1 }).map((item) => item.id)).toEqual([
      "settle",
      "postpone",
      "snooze",
      "rename",
    ]);
  });

  it("counts the threads a bulk menu would postpone", () => {
    const items = withPostponeThreadMenu(menu, { postponableCount: 3, bulk: true });
    const postpone = items.find((item) => item.id === "postpone");
    expect(postpone?.label).toContain("3");
  });

  it("shows the icon only in menus that ask for icons", () => {
    const postponeIcon = (showIcon = false) =>
      withPostponeThreadMenu(menu, { postponableCount: 1, showIcon }).find(
        (item) => item.id === "postpone",
      )?.icon;
    expect(postponeIcon()).toBeUndefined();
    expect(postponeIcon(true)).toBe("bed");
  });

  it("leaves the menu unchanged when nothing can be postponed", () => {
    expect(withPostponeThreadMenu(menu, { postponableCount: 0 })).toEqual(menu);
  });
});
