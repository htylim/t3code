import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { isNamedWorktree, useNamedWorktreeStore } from "./namedWorktreeStore";

const projectRef = scopeProjectRef(EnvironmentId.make("local"), ProjectId.make("project"));
const threadId = ThreadId.make("draft");
const selection = { name: "billing-fix" };

beforeEach(() => useNamedWorktreeStore.setState({ selections: {} }));

describe("named worktree metadata", () => {
  it("does not persist unchanged name selections", () => {
    const store = useNamedWorktreeStore.getState();
    const storage = useNamedWorktreeStore.persist.getOptions().storage!;
    const write = vi.spyOn(storage, "setItem");
    try {
      store.select(projectRef, threadId, null);
      expect(write).not.toHaveBeenCalled();
      store.select(projectRef, threadId, selection);
      write.mockClear();
      store.select(projectRef, threadId, selection);
      expect(write).not.toHaveBeenCalled();
    } finally {
      write.mockRestore();
    }
  });
  it("offers stable directory names for reuse", () => {
    expect(isNamedWorktree("/worktrees/billing-fix")).toBe(true);
    expect(isNamedWorktree("C:\\worktrees\\billing-fix")).toBe(true);
    expect(isNamedWorktree("/worktrees/t3-abcd1234")).toBe(false);
    expect(isNamedWorktree("/worktrees/t3code-abcd1234")).toBe(false);
  });

  it("keeps independent choices for different projects and machines", () => {
    const otherMachine = scopeProjectRef(EnvironmentId.make("remote"), projectRef.projectId);
    const otherProject = scopeProjectRef(projectRef.environmentId, ProjectId.make("other"));
    const store = useNamedWorktreeStore.getState();
    store.select(projectRef, threadId, selection);
    store.select(otherMachine, threadId, { name: "remote-fix" });
    store.select(otherProject, threadId, { name: "other-fix" });
    expect(Object.keys(useNamedWorktreeStore.getState().selections)).toHaveLength(3);
    store.select(projectRef, threadId, null);
    expect(Object.keys(useNamedWorktreeStore.getState().selections)).toHaveLength(2);
  });
});
