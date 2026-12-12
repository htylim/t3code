import { useGT, T } from "gt-react";
import { WorktreeDirectoryName } from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import type { NamedWorktreeSelection } from "../namedWorktreeStore";
import { Input } from "./ui/input";
import { MenuRadioItem } from "./ui/menu";

const isWorktreeDirectoryName = Schema.is(WorktreeDirectoryName);

/** Keep automatic and named creation in one selectable row, with no submit action. */
export function NewWorktreeRow({
  selection,
  active = false,
  disabled,
  nameRequired = false,
  onSelect,
  onSelectionChange,
}: {
  selection: NamedWorktreeSelection | null;
  active?: boolean;
  disabled: boolean;
  nameRequired?: boolean;
  onSelect: (selection: NamedWorktreeSelection | null) => void;
  onSelectionChange?: (selection: NamedWorktreeSelection | null) => void;
}) {
  const gt = useGT();
  const [name, setName] = useState(selection?.name ?? "");
  const directoryName = name.trim();
  const invalid = directoryName.length > 0 && !isWorktreeDirectoryName(directoryName);

  /** Save valid choices while letting the caller decide whether to close the menu. */
  function saveSelection(nextName: string, commit: typeof onSelectionChange) {
    const nextDirectoryName = nextName.trim();
    if (disabled || (nameRequired && !nextDirectoryName)) return;
    if (nextDirectoryName && !isWorktreeDirectoryName(nextDirectoryName)) return;
    commit?.(nextDirectoryName ? { name: nextDirectoryName } : null);
  }

  /** Confirm creation when the row or Enter is pressed. */
  function select() {
    saveSelection(name, onSelect);
  }

  return (
    <>
      <MenuRadioItem
        value="worktree"
        closeOnClick={false}
        data-workspace-initial-focus={active && !selection?.name.trim() ? "" : undefined}
        disabled={disabled}
        onClick={select}
      >
        <span className="flex items-center gap-2">
          <span className="flex shrink-0 items-center gap-2">
            <PlusIcon className="size-3" />
            <T>New worktree</T>
          </span>
          <span
            className="min-w-0 flex-1"
            onClick={(event) => event.stopPropagation()}
            onFocus={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key !== "Escape") event.stopPropagation();
              if (event.key === "Enter") {
                event.preventDefault();
                select();
              }
            }}
          >
            <Input
              size="compact"
              aria-label={gt`Worktree name`}
              data-workspace-initial-focus={active && selection?.name.trim() ? "" : undefined}
              placeholder={nameRequired ? gt`Name (required)` : gt`Name (optional)`}
              aria-required={nameRequired}
              value={name}
              disabled={disabled}
              aria-invalid={invalid}
              onFocus={() => saveSelection(name, onSelectionChange)}
              onChange={(event) => {
                const nextName = event.target.value;
                setName(nextName);
                saveSelection(nextName, onSelectionChange);
              }}
            />
          </span>
        </span>
      </MenuRadioItem>
      {invalid ? (
        <p className="px-2 py-1 text-xs text-destructive">
          <T>Enter a directory name without path separators.</T>
        </p>
      ) : null}
    </>
  );
}
