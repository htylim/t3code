import { describe, expect, it } from "vite-plus/test";
import * as Schema from "effect/Schema";

import { VcsCreateWorktreeInput } from "./git.ts";

const decodeCreateWorktreeInput = Schema.decodeUnknownSync(VcsCreateWorktreeInput);

// Fork: a named worktree's directory must stay inside the task folder root.
describe("VcsCreateWorktreeInput", () => {
  it("accepts a directory name independently of the branch", () => {
    expect(
      decodeCreateWorktreeInput({
        cwd: "/repo",
        refName: "main",
        newRefName: "t3/abcd1234",
        path: null,
        directoryName: "billing-fix",
      }).directoryName,
    ).toBe("billing-fix");
  });

  it.each([
    ".",
    "..",
    "../outside",
    "nested/folder",
    "nested\\folder",
    "/absolute",
    "bad\u0000name",
    " ",
  ])("rejects an invalid worktree directory name %j", (directoryName) => {
    expect(() =>
      decodeCreateWorktreeInput({ cwd: "/repo", refName: "main", path: null, directoryName }),
    ).toThrow();
  });
});
