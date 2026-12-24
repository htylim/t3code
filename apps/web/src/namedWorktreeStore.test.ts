import { describe, expect, it } from "vite-plus/test";

import { isNamedWorktree } from "./namedWorktreeStore";

describe("named worktree metadata", () => {
  it("offers stable directory names for reuse", () => {
    expect(isNamedWorktree("/worktrees/billing-fix")).toBe(true);
    expect(isNamedWorktree("C:\\worktrees\\billing-fix")).toBe(true);
    expect(isNamedWorktree("/worktrees/t3-abcd1234")).toBe(false);
    expect(isNamedWorktree("/worktrees/t3code-abcd1234")).toBe(false);
  });
});
