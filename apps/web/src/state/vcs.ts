import {
  createVcsActionManager,
  createVcsEnvironmentAtoms,
  createVcsStatusRevalidationAtomFamily,
} from "@t3tools/client-runtime/state/vcs";
import * as Equal from "effect/Equal";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

import { connectionAtomRuntime } from "../connection/runtime";
import { subscribeDocumentReturn } from "../lib/documentActivity";
import {
  createEnvironmentRpcQueryAtomFamily,
  createEnvironmentRpcSubscriptionAtomFamily,
} from "@t3tools/client-runtime/state/runtime";
import { ProjectId, type EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { WS_METHODS } from "@t3tools/contracts/rpc";
import { serverEnvironment } from "./server";
import { resolveWorktreeCleanup } from "@t3tools/shared/projectSettings";

const worktreeCleanupSettingsAtom = Atom.family((environmentId: EnvironmentId) =>
  Atom.make((get) => {
    const settings = get(serverEnvironment.settingsValueAtom(environmentId));
    if (!settings) return null;
    return JSON.stringify([
      resolveWorktreeCleanup(settings, null),
      Object.keys(settings.projectSettingsOverrides).map((projectId) => [
        projectId,
        resolveWorktreeCleanup(settings, ProjectId.make(projectId)),
      ]),
    ]);
  }),
);

const vcs = createVcsEnvironmentAtoms(connectionAtomRuntime);
const statusWithEquality = Atom.family((status: ReturnType<typeof vcs.status>) =>
  Atom.withEquality(
    status,
    (previous, next) =>
      Object.is(previous, next) ||
      (AsyncResult.isSuccess(previous) &&
        AsyncResult.isSuccess(next) &&
        previous.waiting === next.waiting &&
        Equal.equals(previous.value, next.value)),
  ),
);

export const vcsEnvironment = {
  ...vcs,
  status: (target: Parameters<typeof vcs.status>[0]) => statusWithEquality(vcs.status(target)),
  worktreeCleanupProgress: createEnvironmentRpcSubscriptionAtomFamily(connectionAtomRuntime, {
    label: "environment-data:fork:worktree-cleanup-progress",
    tag: WS_METHODS.forkWorktreeCleanupProgress,
    idleTtlMs: 0,
  }),
  worktreeCleanupStatus: createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
    label: "environment-data:fork:worktree-cleanup-status",
    tag: WS_METHODS.forkWorktreeCleanupStatus,
    staleTimeMs: 0,
    idleTtlMs: 0,
    refreshIntervalMs: 30_000,
    refreshTrigger: ({ environmentId }) => worktreeCleanupSettingsAtom(environmentId),
  }),
};
export const vcsActionManager = createVcsActionManager(connectionAtomRuntime);

/** Only what a chat view reads, so changing file counts don't re-render it on every edit. */
export const chatGitStatusAtom = Atom.family((status: ReturnType<typeof vcsEnvironment.status>) =>
  Atom.map(status, (result) => {
    const data = AsyncResult.getOrElse(result, () => null);
    if (data === null) return null;
    const { isRepo, refName, headSha, hasWorkingTreeChanges, pr } = data;
    return { isRepo, refName, headSha, hasWorkingTreeChanges, pr };
  }).pipe(Atom.withEquality(Equal.equals)),
);
export const NO_CHAT_GIT_STATUS_ATOM: ReturnType<typeof chatGitStatusAtom> = Atom.make(null);

/**
 * Refreshes a checkout's status when the user comes back to the window, where
 * edits made in another app or terminal may be waiting.
 */
export const vcsStatusRevalidation = createVcsStatusRevalidationAtomFamily({
  refreshStatus: vcsEnvironment.refreshStatus,
  makeInput: (cwd) => ({ cwd, omitResult: true }),
  subscribeWake: subscribeDocumentReturn,
  wakeDebounceMs: 250,
});

export const vcsBranchRevalidation = createVcsStatusRevalidationAtomFamily({
  refreshStatus: vcsEnvironment.refreshBranch,
  subscribeWake: subscribeDocumentReturn,
  wakeDebounceMs: 250,
});
