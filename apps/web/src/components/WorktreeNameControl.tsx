import { type ScopedProjectRef, type ThreadId, WorktreeDirectoryName } from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { T, useGT } from "gt-react";
import { PencilIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { namedWorktreeKey, useNamedWorktreeStore } from "../namedWorktreeStore";
import { ComposerContextLabel } from "./ComposerContextLabel";
import { ComposerControl } from "./chat/ComposerControl";
import { useComposerMenuProps } from "./chat/composerEventScope";
import { Input } from "./ui/input";
import { Popover, PopoverPopup, PopoverTrigger } from "./ui/popover";

const isWorktreeDirectoryName = Schema.is(WorktreeDirectoryName);

/** Edits the name. Only a valid or empty name is saved. */
function WorktreeNameInput(props: {
  savedName: string;
  onSave: (name: string) => void;
  onSubmit: () => void;
}) {
  const gt = useGT();
  const [typedName, setTypedName] = useState(props.savedName);
  const invalid = typedName.trim() !== "" && !isWorktreeDirectoryName(typedName.trim());

  return (
    <div className="grid gap-2">
      <Input
        autoFocus
        size="compact"
        aria-label={gt`Worktree name`}
        aria-invalid={invalid}
        placeholder={gt`Name (optional)`}
        value={typedName}
        onChange={(event) => {
          const directoryName = event.currentTarget.value.trim();
          setTypedName(event.currentTarget.value);
          if (directoryName === "" || isWorktreeDirectoryName(directoryName)) {
            props.onSave(directoryName);
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing || invalid) return;
          event.preventDefault();
          props.onSubmit();
        }}
      />
      {invalid ? (
        <p className="text-xs text-destructive">
          <T>Enter a directory name without path separators.</T>
        </p>
      ) : null}
    </div>
  );
}

/**
 * Names the directory and branch of the worktree that a draft creates. Without a name, the server
 * names both.
 */
export function WorktreeNameControl(props: {
  projectRef: ScopedProjectRef;
  threadId: ThreadId;
  activeWorktreePath: string | null;
  /** True while the next message creates a worktree. */
  startsNewWorktree: boolean;
}) {
  const { projectRef, threadId, activeWorktreePath } = props;
  const gt = useGT();
  const composerFloatingLayerProps = useComposerMenuProps();
  const [open, setOpen] = useState(false);
  const selectionKey = namedWorktreeKey(projectRef, threadId);
  const savedName = useNamedWorktreeStore((store) => store.selections[selectionKey]?.name ?? "");
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the server sets the worktree path when it creates the worktree, and the draft name is spent then
  useEffect(() => {
    if (activeWorktreePath !== null && savedName !== "") {
      useNamedWorktreeStore.getState().select(projectRef, threadId, null);
    }
  }, [activeWorktreePath, projectRef, savedName, threadId]);

  if (!props.startsNewWorktree) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<ComposerControl size="xs" />}
        className="min-w-0 flex-initial justify-start"
        aria-label={savedName ? `${gt`Worktree name`}: ${savedName}` : gt`Worktree name`}
        data-composer-context-control
      >
        <PencilIcon className="size-3 shrink-0" aria-hidden />
        <ComposerContextLabel>{savedName || gt`Name (optional)`}</ComposerContextLabel>
      </PopoverTrigger>
      <PopoverPopup
        align="start"
        side="top"
        width="sm"
        padding="compact"
        {...composerFloatingLayerProps}
      >
        <WorktreeNameInput
          savedName={savedName}
          onSave={(name) =>
            useNamedWorktreeStore
              .getState()
              .select(projectRef, threadId, name === "" ? null : { name })
          }
          onSubmit={() => setOpen(false)}
        />
      </PopoverPopup>
    </Popover>
  );
}
