import { useGT, T } from "gt-react";
import type { ScopedProjectRef } from "@t3tools/contracts/environment";
import { WorktreeDirectoryName } from "@t3tools/contracts/git";
import * as Schema from "effect/Schema";
import { useId, useState } from "react";

import { useWorkspaceChoices } from "../hooks/useWorkspaceChoices";
import type { NamedWorktreeSelection } from "../namedWorktreeStore";
import { type PreviousWorktreeSeed, resolveWorktreeStatusWord } from "./BranchToolbar.logic";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
  DialogFooter,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { RadioGroup, Radio } from "./ui/radio-group";

export interface WorkspaceChangeDialogProps {
  projectRef: ScopedProjectRef;
  projectCwd: string;
  activeWorktreePath: string | null;
  activeBranch: string | null;
  envLocked: boolean;
  canCreateWorktree?: boolean;
  onNewWorktreeSelect: (selection: NamedWorktreeSelection) => Promise<boolean>;
  onUseWorktree: (seed: PreviousWorktreeSeed) => Promise<boolean>;
  onOpenChange: (open: boolean) => void;
  selectionHint?: string | null;
  pending: boolean;
  returnFocus?: HTMLElement | false | undefined;
}
const isWorktreeDirectoryName = Schema.is(WorktreeDirectoryName);
const newWorktreeChoice = "new-worktree";

/** Review a destination and apply it within the same modal, using the composer's workspace list. */
export function WorkspaceChangeDialog(props: WorkspaceChangeDialogProps) {
  const gt = useGT();
  const { rows, localRef, refsQuery } = useWorkspaceChoices(props);
  const currentPath = props.activeWorktreePath ?? props.projectCwd;
  const [destination, setDestination] = useState(currentPath);
  const [name, setName] = useState("");
  const nameInputId = useId();
  const creating = destination === newWorktreeChoice;
  const directoryName = name.trim();
  const invalidName = !!directoryName && !isWorktreeDirectoryName(directoryName);
  const unchanged = destination === currentPath;
  const invalidNewWorktree =
    creating &&
    (!directoryName || invalidName || props.canCreateWorktree === false || !props.activeBranch);
  const disabled = props.envLocked || unchanged || invalidNewWorktree;

  /** Apply only the reviewed destination; the controller rechecks permissions and thread state. */
  async function changeWorkspace() {
    if (disabled) return;
    const accepted = creating
      ? await props.onNewWorktreeSelect({
          name: directoryName,
        })
      : await props.onUseWorktree({ branch: null, worktreePath: destination });
    if (accepted) props.onOpenChange(false);
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!props.pending) props.onOpenChange(open);
      }}
    >
      <DialogPopup showCloseButton={!props.pending} finalFocus={() => props.returnFocus ?? true}>
        <DialogHeader>
          <DialogTitle>
            <T>Change worktree</T>
          </DialogTitle>
          <DialogDescription>
            <T>Choose the checkout this thread will use.</T>
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <RadioGroup
            aria-label={gt`Destination workspace`}
            value={destination}
            disabled={props.envLocked}
            onValueChange={(nextDestination) => setDestination(String(nextDestination))}
          >
            <label className="flex cursor-pointer items-center gap-3">
              <Radio value={props.projectCwd} aria-label={gt`Local checkout`} />
              <span className="min-w-0 flex-1 text-sm">
                <T>Local checkout</T>
                <span className="block truncate text-xs text-muted-foreground">
                  {localRef?.name ?? props.projectCwd}
                </span>
              </span>
              {currentPath === props.projectCwd ? (
                <span className="text-xs text-muted-foreground">current</span>
              ) : null}
            </label>
            {rows.map((row) => (
              <label
                key={row.worktreePath}
                className="flex min-w-0 cursor-pointer items-center gap-3"
              >
                <Radio value={row.worktreePath} aria-label={row.dirName} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate">{row.dirName}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {row.refName ?? gt`Detached HEAD`}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {row.worktreePath === currentPath
                    ? "current"
                    : resolveWorktreeStatusWord({ isBusy: row.isBusy, isDirty: false })}
                </span>
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-3">
              <Radio
                value={newWorktreeChoice}
                aria-label={gt`New worktree`}
                disabled={props.canCreateWorktree === false || !props.activeBranch}
              />
              <span className="text-sm">
                <T>New worktree</T>
              </span>
            </label>
          </RadioGroup>
          {creating ? (
            <div className="grid gap-2">
              <Label htmlFor={nameInputId}>
                <T>Worktree name</T>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id={nameInputId}
                  value={name}
                  disabled={props.envLocked}
                  aria-invalid={invalidName}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              {invalidName ? (
                <p className="text-sm text-destructive">
                  <T>Enter a directory name without path separators.</T>
                </p>
              ) : null}
            </div>
          ) : null}
          {!unchanged ? (
            <div className="space-y-2 text-sm">
              <p>
                {creating
                  ? gt`Create worktree "${{ value1: directoryName || "..." }}" from branch "${{ activeBranch: props.activeBranch }}" and move this thread to it.`
                  : gt`Move this thread to the selected checkout.`}
              </p>
              {!creating ? (
                <p className="break-all text-xs text-muted-foreground">{destination}</p>
              ) : null}
              <p className="text-muted-foreground">
                <T>
                  Files and uncommitted changes will stay in the current checkout. They will not be
                  transferred.
                </T>
              </p>
            </div>
          ) : null}
          {props.selectionHint ? (
            <p role="status" className="text-sm text-muted-foreground">
              {props.selectionHint}
            </p>
          ) : null}
          {refsQuery.error ? (
            <p role="alert" className="text-sm text-destructive">
              {refsQuery.error}
            </p>
          ) : null}
        </DialogPanel>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={props.pending}
            onClick={() => props.onOpenChange(false)}
          >
            <T>Cancel</T>
          </Button>
          <Button disabled={disabled} onClick={() => void changeWorkspace()}>
            {props.pending ? gt`Changing worktree...` : gt`Change worktree`}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
