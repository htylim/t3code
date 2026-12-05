import { ArrowDownIcon, CheckIcon } from "lucide-react";
import { part, plural, T, useGT } from "gt-react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";

import { cn } from "~/lib/utils";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

const ACTION_BUTTON_CLASS_NAME =
  "inline-flex cursor-pointer items-center rounded-md bg-transparent px-1.5 text-xs text-muted-foreground hover:text-foreground";

/** Keep a hover action from starting a card drag or an action sweep. */
function stopPointerDown(event: ReactPointerEvent) {
  event.stopPropagation();
}

/**
 * Snooze a thread, or a workspace card's threads, until someone wakes them.
 *
 * Postpone is a one-click form of Snooze → Indefinitely, so the threads move to Snoozed.
 */
export function SidebarPostponeButton(props: { label: string; onPostpone: () => void }) {
  const handleClick = (event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    props.onPostpone();
  };
  return (
    <SharedTooltipTrigger
      render={
        <button
          type="button"
          aria-label={props.label}
          onClick={handleClick}
          onPointerDown={stopPointerDown}
          className={ACTION_BUTTON_CLASS_NAME}
        />
      }
      label={<T>Snooze indefinitely</T>}
    >
      <ArrowDownIcon aria-hidden className="size-3.5" />
    </SharedTooltipTrigger>
  );
}

/**
 * The end of a workspace card's header: its thread count, swapped for card actions on hover.
 * `onSettle` is null where settling is unavailable; `menuOpen` holds the actions in place.
 */
export function SidebarWorkspaceCardHeaderActions(props: {
  threadCount: number;
  postpone: ReactNode;
  snoozeMenu: ReactNode;
  onSettle: (() => void) | null;
  menuOpen: boolean;
}) {
  const gt = useGT();
  const hasActions =
    props.postpone !== null || props.snoozeMenu !== null || props.onSettle !== null;
  const handleSettleClick = (event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    props.onSettle?.();
  };
  return (
    <span className="group/workspace-header-status relative ml-auto flex h-5 min-w-8 shrink-0 items-stretch justify-end text-xs">
      <span
        aria-label={gt`${plural(
          { count: props.threadCount },
          {
            one: part`${{ count: props.threadCount }} thread`,
            other: part`${{ count: props.threadCount }} threads`,
          },
        )}`}
        className={cn(
          "inline-flex items-center tabular-nums text-secondary-label",
          hasActions &&
            "group-any-hover/workspace-header:hidden group-has-[:focus-visible]/workspace-header-status:hidden",
          props.menuOpen && "hidden",
        )}
      >
        {props.threadCount}
      </span>
      {hasActions ? (
        <span
          onPointerDown={stopPointerDown}
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 flex items-stretch opacity-0 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:static has-[:focus-visible]:opacity-100 group-any-hover/workspace-header:pointer-events-auto group-any-hover/workspace-header:static group-any-hover/workspace-header:opacity-100",
            props.menuOpen && "pointer-events-auto static opacity-100",
          )}
        >
          {props.postpone}
          {props.snoozeMenu}
          {props.onSettle ? (
            <SharedTooltipTrigger
              side="right"
              render={
                <button
                  type="button"
                  aria-label={gt`Settle workspace card`}
                  onClick={handleSettleClick}
                  className={cn(ACTION_BUTTON_CLASS_NAME, "-mr-1 gap-1")}
                />
              }
              label={gt`${plural(
                { count: props.threadCount },
                {
                  one: part`Settle ${{ count: props.threadCount }} thread`,
                  other: part`Settle all ${{ count: props.threadCount }} threads`,
                },
              )}`}
            >
              <CheckIcon className="size-3.5" />
              <T>Settle</T>
            </SharedTooltipTrigger>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
