import {
  EnvironmentId,
  MessageId,
  ProviderInstanceId,
  RunId,
  type VcsRef,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";
import { dedupeRemoteBranchesWithLocalMatches } from "@t3tools/shared/git";
import * as DateTime from "effect/DateTime";
import {
  resolveEnvModeLabel,
  resolveCurrentWorkspaceLabel,
  resolveLockedWorkspaceLabel,
  resolveWorktreeRows,
  resolveRecentWorktreeRows,
  resolveWorktreeStatusWord,
  resolveWorktreeUnpushedWarning,
  type WorktreeThreadState,
  isWorktreeChangeBlocked,
  resolveBranchSelectionTarget,
  resolveDraftEnvModeAfterBranchChange,
  resolveEnvironmentSelectionAfterBranchChange,
  resolveBranchToolbarValue,
  resolveConfirmedSelectedRef,
  resolveLocalCheckoutBranchMismatch,
  sanitizeNewRefName,
  shouldIncludeBranchPickerItem,
  isBranchHoldCurrent,
} from "./BranchToolbar.logic";

describe("resolveDraftEnvModeAfterBranchChange", () => {
  it("switches to local mode when returning from an existing worktree to the main worktree", () => {
    expect(
      resolveDraftEnvModeAfterBranchChange({
        nextWorktreePath: null,
        currentWorktreePath: "/repo/.t3/worktrees/feature-a",
        effectiveEnvMode: "worktree",
      }),
    ).toBe("local");
  });

  it("uses worktree mode when selecting a ref already attached to a worktree", () => {
    expect(
      resolveDraftEnvModeAfterBranchChange({
        nextWorktreePath: "/repo/.t3/worktrees/feature-a",
        currentWorktreePath: null,
        effectiveEnvMode: "local",
      }),
    ).toBe("worktree");
  });
});

describe("resolveEnvironmentSelectionAfterBranchChange", () => {
  it.each([
    ["a remote base keeps Auto balance", false, true, undefined, "auto"],
    ["a remote base keeps a hand-picked machine", false, true, "manual", "manual"],
    ["the default base fill keeps Auto balance", true, false, "auto", "auto"],
    ["a local branch pins its machine", false, false, "auto", "manual"],
  ] as const)("%s", (_label, automatic, remoteBase, current, expected) => {
    expect(resolveEnvironmentSelectionAfterBranchChange({ automatic, remoteBase, current })).toBe(
      expected,
    );
  });
});

describe("resolveBranchToolbarValue", () => {
  it.each([
    ["the checkout's branch", "local", null, "feature", "feature"],
    ["the thread's branch until status loads", "local", null, undefined, "main"],
    ["the new worktree's base, not the checkout's", "worktree", null, null, "main"],
  ] as const)("shows %s", (_label, envMode, activeWorktreePath, currentGitBranch, expected) => {
    expect(
      resolveBranchToolbarValue({
        envMode,
        activeWorktreePath,
        activeThreadBranch: "main",
        currentGitBranch,
      }),
    ).toBe(expected);
  });
});

describe("resolveLocalCheckoutBranchMismatch", () => {
  it("detects when a local thread is associated with a different branch than the checkout", () => {
    expect(
      resolveLocalCheckoutBranchMismatch({
        effectiveEnvMode: "local",
        activeWorktreePath: null,
        activeThreadBranch: "feature/thread",
        currentGitBranch: "feature/current",
      }),
    ).toEqual({
      threadBranch: "feature/thread",
      currentBranch: "feature/current",
    });
  });
});

describe("dedupeRemoteBranchesWithLocalMatches", () => {
  it.each([
    ["feature/demo", "origin/feature/demo", true],
    ["feature/demo", "feature/demo", false],
  ])("filters origin ref %s / %s (hidden: %s)", (localName, remoteName, hidden) => {
    const input: VcsRef[] = [
      {
        name: localName,
        current: false,
        isDefault: false,
        worktreePath: null,
      },
      {
        name: remoteName,
        isRemote: true,
        remoteName: "origin",
        current: false,
        isDefault: false,
        worktreePath: null,
      },
      {
        name: "origin/feature/remote-only",
        isRemote: true,
        remoteName: "origin",
        current: false,
        isDefault: false,
        worktreePath: null,
      },
    ];

    const result = dedupeRemoteBranchesWithLocalMatches(input);
    const expected = hidden ? [input[0], input[2]] : input;
    expect(result).toEqual(expected);
    for (const [index, ref] of result.entries()) {
      expect(ref).toBe(expected[index]);
    }
  });
});

describe("resolveBranchSelectionTarget", () => {
  it("reuses an existing secondary worktree for the selected ref", () => {
    expect(
      resolveBranchSelectionTarget({
        activeProjectCwd: "/repo/nested-checkout/packages/app",
        activeProjectCheckoutRoot: "/repo/nested-checkout",
        activeWorktreePath: null,
        refName: { isDefault: true, worktreePath: "/repo" },
      }),
    ).toEqual({
      checkoutCwd: "/repo",
      nextWorktreePath: "/repo",
      reuseExistingWorktree: true,
      staysInActiveCheckout: false,
    });
    expect(
      resolveBranchSelectionTarget({
        activeProjectCwd: "/repo",
        activeWorktreePath: "/repo/.t3/worktrees/feature-a",
        refName: {
          isDefault: false,
          worktreePath: "/repo/.t3/worktrees/feature-b",
        },
      }),
    ).toEqual({
      checkoutCwd: "/repo/.t3/worktrees/feature-b",
      nextWorktreePath: "/repo/.t3/worktrees/feature-b",
      reuseExistingWorktree: true,
      staysInActiveCheckout: false,
    });
  });

  it("switches back to the main repo when the ref already lives there", () => {
    // A subdirectory project's own checkout is reported at the repository root.
    // The checkout root is undefined until the project's status loads.
    for (const [activeProjectCwd, activeWorktreePath, activeProjectCheckoutRoot] of [
      ["/repo", "/repo/.t3/worktrees/feature-a", "/repo"],
      ["/repo/packages/app", "/repo/.t3/worktrees/feature-a", "/repo"],
      ["/repo/packages/app", null, "/repo"],
      ["/repo/packages/app", "/repo/.t3/worktrees/feature-a", undefined],
      ["/repo/packages/app", null, undefined],
    ] as const) {
      expect(
        resolveBranchSelectionTarget({
          activeProjectCwd,
          activeProjectCheckoutRoot,
          activeWorktreePath,
          refName: {
            isDefault: true,
            worktreePath: "/repo",
          },
        }),
      ).toEqual({
        checkoutCwd: "/repo",
        nextWorktreePath: null,
        reuseExistingWorktree: true,
        // A ref listed in the thread's own checkout may be stale, so it is checked out, not assumed.
        staysInActiveCheckout: activeWorktreePath === null,
      });
    }
  });

  it("keeps checkout in the current worktree for non-default refs", () => {
    expect(
      resolveBranchSelectionTarget({
        activeProjectCwd: "/repo",
        activeWorktreePath: "/repo/.t3/worktrees/feature-a",
        refName: {
          isDefault: false,
          worktreePath: null,
        },
      }),
    ).toEqual({
      checkoutCwd: "/repo/.t3/worktrees/feature-a",
      nextWorktreePath: "/repo/.t3/worktrees/feature-a",
      reuseExistingWorktree: false,
      staysInActiveCheckout: true,
    });
  });
});

describe("isWorktreeChangeBlocked", () => {
  const runtime = (status: "preparing" | "running" | "completed") => ({
    status,
    activeRunId: status === "completed" ? null : RunId.make("run"),
    providerInstanceId: ProviderInstanceId.make("codex"),
    providerName: null,
    lastError: null,
  });

  it.each([
    ["preparing", "/repo/wt-a", null, true],
    ["running", "/repo/wt-a", "/repo/wt-b", true],
    ["running", "/repo/wt-a", "/repo/wt-a", false],
    ["completed", "/repo/wt-a", null, false],
  ] as const)(
    "a %s turn moving %s -> %s is blocked: %s",
    (status, currentWorktreePath, nextWorktreePath, blocked) => {
      expect(
        isWorktreeChangeBlocked({
          runtime: runtime(status),
          currentWorktreePath,
          nextWorktreePath,
        }),
      ).toBe(blocked);
    },
  );
});

describe("shouldIncludeBranchPickerItem", () => {
  it("matches a Greek branch when the lowercased query ends in final sigma", () => {
    for (const normalizedQuery of ["feature/ΟΣ".toLowerCase(), "feature/οσ"]) {
      expect(
        shouldIncludeBranchPickerItem({
          itemValue: "feature/ΟΣΑ",
          normalizedQuery,
          createBranchItemValue: null,
          checkoutPullRequestItemValue: null,
        }),
      ).toBe(true);
    }
  });
});

describe("isBranchHoldCurrent", () => {
  const environmentId = EnvironmentId.make("env-a");
  const hold = {
    branch: "feature",
    environmentId,
    checkouts: [{ cwd: "/repo", replaces: "main" }],
  };
  const current = { canonicalBranch: "main", environmentId, cwd: "/repo" };

  it("keeps showing the checked-out branch while status still reports the old one", () => {
    expect(isBranchHoldCurrent(hold, current)).toBe(true);
  });

  it("lets go once status moves, even to a different branch than the checkout", () => {
    for (const canonicalBranch of ["feature", "other", null]) {
      expect(isBranchHoldCurrent(hold, { ...current, canonicalBranch })).toBe(false);
    }
  });
});

describe("sanitizeNewRefName", () => {
  it("collapses a run of whitespace into a single dash", () => {
    expect(sanitizeNewRefName("new   branch")).toBe("new-branch");
  });
});

describe("resolveConfirmedSelectedRef", () => {
  const listed: VcsRef = {
    name: "previous",
    isRemote: false,
    current: false,
    isDefault: false,
    worktreePath: "/worktree-b",
  };

  it.each([
    [
      "the claimed worktree still has it checked out",
      [{ ...listed, current: true }],
      "/worktree-b",
    ],
    ["the claimed worktree lists it but not as current", [listed], null],
  ] as const)("%s", (_label, refs, expected) => {
    expect(resolveConfirmedSelectedRef(listed, refs === null ? null : { refs }).worktreePath).toBe(
      expected,
    );
  });
});

describe("resolveEnvModeLabel", () => {
  it("uses explicit workspace labels", () => {
    expect(resolveEnvModeLabel("local")).toBe("Current checkout");
    expect(resolveEnvModeLabel("worktree")).toBe("New worktree");
  });
});

describe("resolveCurrentWorkspaceLabel", () => {
  it("describes the main repo checkout when no worktree path is active", () => {
    expect(resolveCurrentWorkspaceLabel(null)).toBe("Current checkout");
  });

  it("shows the directory name of the attached worktree", () => {
    expect(resolveCurrentWorkspaceLabel("/repo/.t3/worktrees/feature-a")).toBe("feature-a");
  });
});

describe("worktree directory labels", () => {
  it.each([
    ["/repo/worktrees/feature-a/", "feature-a"],
    ["C:\\repo\\worktrees\\feature-b\\", "feature-b"],
  ])("uses the final directory in %s", (worktreePath, expectedName) => {
    expect(resolveCurrentWorkspaceLabel(worktreePath)).toBe(expectedName);
    expect(resolveLockedWorkspaceLabel(worktreePath, "worktree")).toBe(expectedName);
  });
});

describe("resolveLockedWorkspaceLabel", () => {
  it("keeps the checkout label when locked", () => {
    expect(resolveLockedWorkspaceLabel(null, "local")).toBe("Local checkout");
  });

  it("keeps the worktree name when locked", () => {
    expect(resolveLockedWorkspaceLabel("/repo/.t3/worktrees/feature-a", "worktree")).toBe(
      "feature-a",
    );
  });

  it("labels a worktree being created", () => {
    expect(resolveLockedWorkspaceLabel(null, "worktree")).toBe("New worktree");
  });
});

describe("workspace rows", () => {
  /** Builds only the ref fields consumed by the workspace list. */
  function ref(name: string, worktreePath: string, isRemote = false): VcsRef {
    return { name, worktreePath, isRemote, current: false, isDefault: false };
  }

  /** Defaults to the completed, unsettled subagent that caused false busy labels. */
  function worktreeThread(overrides: Partial<WorktreeThreadState> = {}): WorktreeThreadState {
    return {
      worktreePath: "/trees/alpha",
      archivedAt: null,
      settledOverride: null,
      relationshipToParent: "subagent",
      status: "completed",
      ...overrides,
    };
  }

  it("deduplicates local paths, keeps the selected worktree sorted and excludes main", () => {
    const rows = resolveWorktreeRows({
      refs: [
        ref("z", "/trees/zeta"),
        ref("a", "/trees/alpha"),
        ref("alias", "/trees/alpha"),
        ref("main", "/repo"),
        ref("current", "/current"),
        ref("remote", "/remote", true),
      ],
      threads: [],
      activeProjectCwd: "/repo",
      activeWorktreePath: "/current",
    });
    expect(rows.map((row) => row.dirName)).toEqual(["alpha", "current", "zeta"]);
    expect(rows.every((row) => !row.isBusy && row.isIdle)).toBe(true);
  });

  it("sorts worktrees by conversation activity, ignoring cleanup and visit timestamps", () => {
    const rows = resolveWorktreeRows({
      refs: [
        ref("alpha", "/trees/alpha"),
        ref("beta", "/trees/beta"),
        ref("gamma", "/trees/gamma"),
        ref("delta", "/trees/delta"),
        ref("message", "/trees/message"),
        ref("empty", "/trees/empty"),
        ref("prompt", "/trees/prompt"),
      ],
      threads: [],
      activeProjectCwd: "/repo",
      activeWorktreePath: "/trees/alpha",
    });
    const older = DateTime.makeUnsafe("2026-11-01T12:00:00Z");
    const newer = DateTime.makeUnsafe("2026-11-02T12:00:00Z");
    const housekeeping = DateTime.makeUnsafe("2026-11-03T12:00:00Z");
    const thread = {
      createdAt: older,
      updatedAt: older,
      lastVisitedAt: null,
      latestUserMessageAt: null,
      latestVisibleMessage: null,
    };
    const cleanedUpThread = {
      ...thread,
      worktreePath: "/trees/alpha",
      latestUserMessageAt: older,
      latestRunCompletedAt: older,
      updatedAt: housekeeping,
      lastVisitedAt: housekeeping,
    };
    const recentRows = resolveRecentWorktreeRows(rows, [
      cleanedUpThread,
      { ...thread, worktreePath: "/trees/beta", latestRunRequestedAt: newer },
      { ...thread, worktreePath: "/trees/gamma", latestRunCompletedAt: newer },
      { ...thread, worktreePath: "/trees/beta" },
      {
        ...thread,
        worktreePath: "/trees/message",
        latestVisibleMessage: {
          id: MessageId.make("reply"),
          role: "assistant",
          text: "Done",
          updatedAt: newer,
        },
      },
      { ...thread, worktreePath: "/trees/prompt", latestUserMessageAt: newer },
      { ...thread, worktreePath: "/trees/empty" },
      { ...thread, worktreePath: null, latestRunRequestedAt: housekeeping },
    ]);
    expect(recentRows.map((row) => row.dirName)).toEqual([
      "beta",
      "gamma",
      "message",
      "prompt",
      "alpha",
      "empty",
      "delta",
    ]);
    expect(recentRows.map((row) => row.lastUsedAt)).toEqual([
      DateTime.toEpochMillis(newer),
      DateTime.toEpochMillis(newer),
      DateTime.toEpochMillis(newer),
      DateTime.toEpochMillis(newer),
      DateTime.toEpochMillis(older),
      DateTime.toEpochMillis(older),
      null,
    ]);
  });

  it("keeps a selected worktree visible in order while its ref is unavailable", () => {
    const rows = resolveWorktreeRows({
      refs: [ref("z", "/trees/zeta"), ref("a", "/trees/alpha")],
      threads: [],
      activeProjectCwd: "/repo",
      activeWorktreePath: "/trees/billing-fix",
      activeBranch: "feature/billing",
    });
    expect(rows.map((row) => row.dirName)).toEqual(["alpha", "billing-fix", "zeta"]);
    expect(rows[1]?.refName).toBe("feature/billing");
  });

  it("keeps detached worktrees at the same commit distinct without assigning a branch", () => {
    const rows = resolveWorktreeRows({
      refs: [
        { ...ref("deadbeef", "/trees/alpha"), isDetached: true },
        { ...ref("deadbeef", "/trees/beta"), isDetached: true },
        ref("feature/named", "/trees/named"),
      ],
      threads: [],
      activeProjectCwd: "/repo",
      activeWorktreePath: null,
    });
    expect(rows.map(({ worktreePath, refName }) => ({ worktreePath, refName }))).toEqual([
      { worktreePath: "/trees/alpha", refName: null },
      { worktreePath: "/trees/beta", refName: null },
      { worktreePath: "/trees/named", refName: "feature/named" },
    ]);
  });

  it("distinguishes busy idle threads, settled history and archived running turns", () => {
    const rows = resolveWorktreeRows({
      refs: [ref("busy", "/busy"), ref("settled", "/settled"), ref("archived", "/archived")],
      threads: [
        {
          worktreePath: "/busy",
          archivedAt: null,
          settledOverride: null,
          relationshipToParent: null,
          status: "completed",
        },
        {
          worktreePath: "/settled",
          archivedAt: null,
          settledOverride: "settled",
          relationshipToParent: null,
          status: "idle",
        },
        {
          worktreePath: "/archived",
          archivedAt: "2026-09-01",
          settledOverride: null,
          relationshipToParent: null,
          status: "running",
        },
      ],
      activeProjectCwd: "/repo",
      activeWorktreePath: null,
    });
    expect(rows.map(({ dirName, isBusy, isIdle }) => ({ dirName, isBusy, isIdle }))).toEqual([
      { dirName: "archived", isBusy: true, isIdle: false },
      { dirName: "busy", isBusy: true, isIdle: true },
      { dirName: "settled", isBusy: false, isIdle: true },
    ]);
  });

  it("releases worktrees with settled parents and completed hidden subagents", () => {
    const rows = resolveWorktreeRows({
      refs: [ref("alpha", "/trees/alpha"), ref("beta", "/trees/beta")],
      threads: [
        worktreeThread({ relationshipToParent: null, settledOverride: "settled" }),
        worktreeThread(),
        worktreeThread({ status: "idle" }),
        worktreeThread({
          worktreePath: "/trees/beta",
          relationshipToParent: null,
          settledOverride: "settled",
        }),
        worktreeThread({ worktreePath: "/trees/beta" }),
        worktreeThread({ worktreePath: null, relationshipToParent: null, status: "idle" }),
      ],
      activeProjectCwd: "/repo",
      activeWorktreePath: null,
    });

    expect(rows.map(({ dirName, isBusy, isIdle }) => ({ dirName, isBusy, isIdle }))).toEqual([
      { dirName: "alpha", isBusy: false, isIdle: true },
      { dirName: "beta", isBusy: false, isIdle: true },
    ]);
  });

  it.each(["idle", "completed", "failed", "interrupted", "cancelled", "rolled_back"] as const)(
    "does not reserve a worktree for a %s subagent",
    (status) => {
      const rows = resolveWorktreeRows({
        refs: [ref("alpha", "/trees/alpha")],
        threads: [worktreeThread({ status })],
        activeProjectCwd: "/repo",
        activeWorktreePath: null,
      });

      expect(rows[0]).toMatchObject({ isBusy: false, isIdle: true });
    },
  );

  it.each([
    { status: "preparing", pendingBackgroundTasks: [] },
    { status: "queued", pendingBackgroundTasks: [] },
    { status: "starting", pendingBackgroundTasks: [] },
    { status: "running", pendingBackgroundTasks: [] },
    { status: "waiting", pendingBackgroundTasks: [] },
    { status: "completed", pendingBackgroundTasks: [{ taskId: "sleep", kind: "command" }] },
  ] as const)(
    "reserves a worktree for a $status subagent with $pendingBackgroundTasks even when archived or settled",
    ({ status, pendingBackgroundTasks }) => {
      const rows = resolveWorktreeRows({
        refs: [ref("alpha", "/trees/alpha")],
        threads: [
          worktreeThread({
            status,
            pendingBackgroundTasks,
            archivedAt: "2026-10-07",
            settledOverride: "settled",
          }),
        ],
        activeProjectCwd: "/repo",
        activeWorktreePath: null,
      });

      expect(rows[0]).toMatchObject({ isBusy: true, isIdle: false });
    },
  );

  it.each([null, "fork"] as const)(
    "keeps an unsettled conversation with parent relationship %s busy between turns",
    (relationshipToParent) => {
      const rows = resolveWorktreeRows({
        refs: [ref("alpha", "/trees/alpha")],
        threads: [worktreeThread({ relationshipToParent })],
        activeProjectCwd: "/repo",
        activeWorktreePath: null,
      });

      expect(rows[0]).toMatchObject({ isBusy: true, isIdle: true });
    },
  );

  it.each([
    [true, true, "busy"],
    [true, false, "busy"],
    [false, true, "dirty"],
    [false, false, null],
  ] as const)("resolves busy=%s dirty=%s", (isBusy, isDirty, expected) => {
    expect(resolveWorktreeStatusWord({ isBusy, isDirty })).toBe(expected);
  });
});

describe("worktree removal upstream warning", () => {
  it("does not describe distance to the default branch as unpushed commits", () => {
    const status = { hasUpstream: false, aheadCount: 0, aheadOfDefaultCount: 1021 };
    expect(resolveWorktreeUnpushedWarning(status)).toBe("No upstream");
  });
  it("uses the tracked upstream count", () => {
    expect(resolveWorktreeUnpushedWarning({ hasUpstream: true, aheadCount: 3 })).toBe(
      "3 unpushed commits",
    );
  });
  it("does not invent a count before status loads", () => {
    expect(resolveWorktreeUnpushedWarning(null)).toBe("Unpushed commit count unavailable");
    expect(
      resolveWorktreeUnpushedWarning({ isRepo: false, hasUpstream: false, aheadCount: 0 }),
    ).toBe("Unpushed commit count unavailable");
  });
});
