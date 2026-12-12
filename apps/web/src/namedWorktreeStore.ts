import { type ScopedProjectRef, type ThreadId } from "@t3tools/contracts";
import { isTemporaryWorktreeBranch } from "@t3tools/shared/git";
import * as Schema from "effect/Schema";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "./lib/storage";

const NamedWorktreeSelection = Schema.Struct({ name: Schema.String });
export type NamedWorktreeSelection = typeof NamedWorktreeSelection.Type;
const PersistedNamedWorktrees = Schema.Struct({
  selections: Schema.Record(Schema.String, NamedWorktreeSelection),
});
const decodePersistedNamedWorktrees = Schema.decodeUnknownSync(PersistedNamedWorktrees);

interface NamedWorktreeState {
  selections: Record<string, NamedWorktreeSelection>;
  /** Save a draft name. An empty name keeps automatic directory naming. */
  select: (
    projectRef: ScopedProjectRef,
    threadId: ThreadId,
    selection: NamedWorktreeSelection | null,
  ) => void;
}

/** Scope browser-only metadata to the machine, project, and thread or absolute path. */
export function namedWorktreeKey(projectRef: ScopedProjectRef, threadIdOrPath: string): string {
  return JSON.stringify([projectRef.environmentId, projectRef.projectId, threadIdOrPath]);
}

/** Keep automatic folders out of the reuse list. */
export function isNamedWorktree(worktreePath: string): boolean {
  const directoryName = worktreePath.split(/[\\/]/).at(-1) ?? worktreePath;
  return !isTemporaryWorktreeBranch(directoryName);
}

/** Keep unsent worktree names scoped to the draft. */
export const useNamedWorktreeStore = create<NamedWorktreeState>()(
  persist(
    (set, get) => ({
      selections: {},
      select: (projectRef, threadId, selection) => {
        const key = namedWorktreeKey(projectRef, threadId);
        const current = get().selections[key];
        if (!current && !selection) return;
        if (current?.name === selection?.name) return;
        const selections = { ...get().selections };
        if (selection) selections[key] = selection;
        else delete selections[key];
        set({ selections });
      },
    }),
    {
      name: "t3code:fork:named-worktrees:v1",
      storage: createJSONStorage(() =>
        resolveStorage(typeof window === "undefined" ? undefined : window.localStorage),
      ),
      partialize: (state) => ({ selections: state.selections }),
      merge: (persistedState, currentState) => {
        try {
          return {
            ...currentState,
            ...decodePersistedNamedWorktrees(persistedState),
          };
        } catch {
          return currentState;
        }
      },
    },
  ),
);
