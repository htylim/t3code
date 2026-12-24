import { mSource, msg } from "gt-react";
import type { ContextMenuItem } from "@t3tools/contracts/ipc";

import type { MessageResolver } from "../i18n/messages";

/**
 * Add Postpone (snooze until woken) just before Snooze. `postponableCount` is how many threads it
 * would snooze; zero leaves the menu unchanged. A `bulk` menu shows the count. Set `showIcon` only
 * for a menu whose other entries have icons.
 */
export function withPostponeThreadMenu<ActionId extends string>(
  menu: readonly ContextMenuItem<ActionId>[],
  selection: {
    readonly postponableCount: number;
    readonly bulk?: boolean;
    readonly showIcon?: boolean;
  },
  resolve: MessageResolver = mSource,
): ContextMenuItem<ActionId | "postpone">[] {
  const combinedMenu: ContextMenuItem<ActionId | "postpone">[] = [...menu];
  if (selection.postponableCount === 0) return combinedMenu;
  const postpone: ContextMenuItem<"postpone"> = selection.bulk
    ? {
        id: "postpone",
        label: resolve(msg`Postpone (${{ count: selection.postponableCount }})`),
      }
    : {
        id: "postpone",
        label: resolve(msg({ context: "verb, postpone the thread" })`Postpone`),
        ...(selection.showIcon ? { icon: "bed" } : {}),
      };
  const snoozeIndex = combinedMenu.findIndex((entry) => entry.id === "snooze");
  const settleIndex = combinedMenu.findIndex((entry) => entry.id === "settle");
  const insertionIndex = snoozeIndex >= 0 ? snoozeIndex : settleIndex >= 0 ? settleIndex : 0;
  combinedMenu.splice(insertionIndex, 0, postpone);
  return combinedMenu;
}
