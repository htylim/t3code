import { useGT } from "gt-react";
import { TriangleAlertIcon } from "lucide-react";

import { Tooltip, TooltipPopup, TooltipTrigger } from "./ui/tooltip";

/** One worktree that a cleanup confirmation is about to delete. */
export interface WorktreeConfirmationDetail {
  readonly key: string;
  readonly name: string;
  readonly path: string;
  /** Why its local changes are protected, or null when nothing would be lost. */
  readonly warning: string | null;
}

/** Lists the worktrees a cleanup deletes, and marks the ones with protected local changes. */
export function WorktreeConfirmationList(props: {
  readonly worktrees: readonly WorktreeConfirmationDetail[];
}) {
  const gt = useGT();
  return (
    <ul
      aria-label={gt`Selected worktrees`}
      className="divide-y divide-border rounded-md border border-border text-left"
    >
      {props.worktrees.map((worktree) => (
        <li key={worktree.key} className="flex items-start gap-2 px-3 py-2">
          {worktree.warning ? (
            <TriangleAlertIcon
              aria-label={gt`Protected local changes`}
              className="mt-0.5 size-4 shrink-0 text-warning-foreground"
            />
          ) : (
            <span aria-hidden className="size-4 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{worktree.name}</p>
            {worktree.warning ? (
              <p className="text-xs text-warning-foreground">{worktree.warning}</p>
            ) : null}
            <Tooltip>
              <TooltipTrigger
                render={<p className="truncate text-xs text-muted-foreground" tabIndex={0} />}
              >
                {worktree.path}
              </TooltipTrigger>
              <TooltipPopup>{worktree.path}</TooltipPopup>
            </Tooltip>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Lists what a forced worktree removal would discard. */
export function ForceRemovalReasons(props: { readonly reasons: readonly string[] }) {
  return (
    <ul className="list-disc pl-5 text-sm text-muted-foreground">
      {props.reasons.map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </ul>
  );
}
