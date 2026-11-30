import type { ContextMenuItem } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { withPostponeThreadMenu } from "./Sidebar.postpone";

const resolve = (message: string) => message;
const menu: ContextMenuItem<"settle" | "snooze" | "rename">[] = [
  { id: "settle", label: "Settle thread" },
  { id: "snooze", label: "Snooze" },
  { id: "rename", label: "Rename" },
];

describe("withPostponeThreadMenu", () => {
  it("adds Postpone just before Snooze", () => {
    expect(
      withPostponeThreadMenu(menu, { postponableCount: 1 }, resolve).map((item) => item.id),
    ).toEqual(["settle", "postpone", "snooze", "rename"]);
  });

  it("counts the threads a bulk menu would postpone", () => {
    const items = withPostponeThreadMenu(menu, { postponableCount: 3, bulk: true }, resolve);
    const postpone = items.find((item) => item.id === "postpone");
    expect(postpone?.icon).toBeUndefined();
    expect(postpone?.label).toContain("3");
  });

  it("leaves the menu unchanged when nothing can be postponed", () => {
    expect(withPostponeThreadMenu(menu, { postponableCount: 0 }, resolve)).toEqual(menu);
  });
});
