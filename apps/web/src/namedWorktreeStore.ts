import type { ScopedProjectRef } from "@t3tools/contracts/environment";
import { isTemporaryWorktreeBranch } from "@t3tools/shared/git";

/** The name a user gives to a worktree they create from Edit workspace. */
export interface NamedWorktreeSelection {
  readonly name: string;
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
