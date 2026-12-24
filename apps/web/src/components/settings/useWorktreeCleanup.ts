import type { MessageResolver } from "../../i18n/messages";
import { mSource, msg, useGT, useMessages } from "gt-react";
import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { AuthSourceControlWriteScope } from "@t3tools/contracts/auth";
import {
  FORK_WORKTREE_MEASUREMENTS_BATCH_LIMIT,
  supportsForkWorktrees,
  supportsForkWorktreeMeasurements,
} from "@t3tools/contracts/forkWorktrees";
import { normalizeProjectPathForComparison } from "@t3tools/shared/path";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { createElement, useContext, useRef, useState } from "react";

import { executeAtomQuery } from "@t3tools/client-runtime/state/runtime";
import { requestConfirmDialog } from "../../confirmDialog";
import { WorktreeConfirmationList } from "../WorktreeConfirmationDetails";
import { formatBytes } from "../../lib/formatBytes";
import { readEnvironment, useEnvironments } from "../../state/environments";
import { readProjects, readThreadShells } from "../../state/entities";
import { formatEnvironmentQueryError } from "../../state/query";
import { readEnvironmentScope } from "../../state/session";
import { useAtomCommand } from "../../state/use-atom-command";
import { vcsEnvironment } from "../../state/vcs";
import { isThreadWorkspaceBusy, isWorktreeThreadRunning } from "../BranchToolbar.logic";
import { toastManager } from "../ui/toast";
import {
  runWorktreeBulkCleanup,
  summarizeWorktreeBytes,
  worktreeCleanupKey,
  worktreeContainsProject,
  type WorktreeCleanupTarget,
} from "./worktreeBulkCleanup";

export interface WorktreeMeasurement {
  readonly bytes: number | null;
  readonly pending: boolean;
  readonly queued?: boolean;
  readonly error: string | null;
}

/** A size whose error text waits for the component's language. */
interface UnresolvedWorktreeMeasurement extends Omit<WorktreeMeasurement, "error"> {
  readonly describeError: ((resolve: MessageResolver) => string) | null;
}

/** Match server-normalized paths while sharing estimates across project records. */
function measurementPathKey(cwd: string, worktreePath: string): string {
  return JSON.stringify([
    normalizeProjectPathForComparison(cwd),
    normalizeProjectPathForComparison(worktreePath),
  ]);
}

const measurementsAtom = Atom.family((targetsKey: string) =>
  Atom.make((get) => {
    const [targets, supportedEnvironments] = JSON.parse(targetsKey) as [
      readonly WorktreeCleanupTarget[],
      readonly string[],
    ];
    const measurements = new Map<string, UnresolvedWorktreeMeasurement>();
    const byEnvironment = new Map<
      WorktreeCleanupTarget["projectRef"]["environmentId"],
      WorktreeCleanupTarget[]
    >();
    for (const target of targets) {
      const environmentTargets = byEnvironment.get(target.projectRef.environmentId);
      if (environmentTargets === undefined)
        byEnvironment.set(target.projectRef.environmentId, [target]);
      else environmentTargets.push(target);
    }
    for (const [environmentId, environmentTargets] of byEnvironment) {
      if (!supportedEnvironments.includes(environmentId)) {
        for (const target of environmentTargets)
          measurements.set(worktreeCleanupKey(target), {
            bytes: null,
            pending: false,
            describeError: (resolve) =>
              resolve(msg("Update this Fork server to stream worktree sizes.")),
          });
        continue;
      }
      const requested = new Map(
        environmentTargets.map((target) => [
          JSON.stringify([target.projectCwd, target.path]),
          { cwd: target.projectCwd, path: target.path },
        ]),
      );
      const ordered = [...requested.values()].sort(
        (left, right) => left.cwd.localeCompare(right.cwd) || left.path.localeCompare(right.path),
      );
      const byPath = new Map<string, UnresolvedWorktreeMeasurement>();
      for (
        let offset = 0;
        offset < ordered.length;
        offset += FORK_WORKTREE_MEASUREMENTS_BATCH_LIMIT
      ) {
        const batch = ordered.slice(offset, offset + FORK_WORKTREE_MEASUREMENTS_BATCH_LIMIT);
        const subscription = get(
          vcsEnvironment.worktreeMeasurements({ environmentId, input: { worktrees: batch } }),
        );
        const snapshot = AsyncResult.getOrElse(subscription, () => null);
        const snapshotByPath = new Map(
          snapshot?.worktrees.map((measurement) => [
            measurementPathKey(measurement.cwd, measurement.path),
            measurement,
          ]),
        );
        for (const target of batch) {
          const measurement = snapshotByPath.get(measurementPathKey(target.cwd, target.path));
          let describeError: UnresolvedWorktreeMeasurement["describeError"] = null;
          if (subscription._tag === "Failure")
            describeError = (resolve) => formatEnvironmentQueryError(subscription.cause, resolve);
          else if (measurement?.state === "unavailable")
            describeError = (resolve) => resolve(msg("Space estimate unavailable"));
          byPath.set(measurementPathKey(target.cwd, target.path), {
            bytes: measurement?.reclaimableBytes ?? null,
            pending:
              describeError === null &&
              (measurement === undefined ||
                measurement.state === "queued" ||
                measurement.state === "measuring"),
            queued: measurement === undefined || measurement.state === "queued",
            describeError,
          });
        }
      }
      for (const target of environmentTargets)
        measurements.set(
          worktreeCleanupKey(target),
          byPath.get(measurementPathKey(target.projectCwd, target.path))!,
        );
    }
    return measurements;
  }),
);

/** Writes each error in the component's language. */
function resolveMeasurementErrors(
  unresolvedMeasurements: ReadonlyMap<string, UnresolvedWorktreeMeasurement>,
  resolve: MessageResolver,
): ReadonlyMap<string, WorktreeMeasurement> {
  const measurements = new Map<string, WorktreeMeasurement>();
  for (const [worktreeKey, { describeError, ...size }] of unresolvedMeasurements) {
    const error = describeError === null ? null : describeError(resolve);
    measurements.set(worktreeKey, { ...size, error });
  }
  return measurements;
}

/** Share batched size subscriptions per environment and keep selection totals on the same results. */
export function useWorktreeMeasurements(targets: readonly WorktreeCleanupTarget[]) {
  const messages = useMessages();
  const { environments } = useEnvironments();
  const supported = environments
    .filter((environment) =>
      supportsForkWorktreeMeasurements(environment.serverConfig?.environment.capabilities),
    )
    .map((environment) => environment.environmentId);
  const unresolvedMeasurements = useAtomValue(
    measurementsAtom(JSON.stringify([targets, supported])),
  );
  return resolveMeasurementErrors(unresolvedMeasurements, messages);
}

/** Sum only known estimates and keep unknown or pending sizes visible to the user. */
export function worktreeSpaceEstimate(
  measurements: ReadonlyMap<string, WorktreeMeasurement>,
  compact = false,
  resolve: MessageResolver = mSource,
): string {
  const summary = summarizeWorktreeBytes(
    [...measurements.values()].map((measurement) =>
      measurement.error !== null ? null : measurement.bytes,
    ),
  );
  if (summary.knownCount === 0 && summary.unknownCount > 0)
    return compact ? resolve(msg("Size unknown")) : resolve(msg("Space estimate unavailable"));
  const estimate = compact
    ? `~${formatBytes(summary.bytes)}`
    : resolve(msg`~${{ bytes: formatBytes(summary.bytes) }} to reclaim`);
  return summary.unknownCount > 0
    ? resolve(msg`${{ estimate }} + ${{ count: summary.unknownCount }} unknown`)
    : estimate;
}

/** Recheck destination permissions, checkout ownership and local changes around one bulk confirmation. */
export function useWorktreeCleanup(
  measurements: ReadonlyMap<string, WorktreeMeasurement>,
  onRemoved: (target: WorktreeCleanupTarget) => void,
) {
  const gt = useGT();
  const registry = useContext(RegistryContext);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const readRefs = useAtomCommand(vcsEnvironment.readWorktrees, { reportFailure: false });
  const refreshStatus = useAtomCommand(vcsEnvironment.refreshStatus, { reportFailure: false });
  const removeWorktree = useAtomCommand(vcsEnvironment.removeWorktree, { reportFailure: false });

  /** Read fresh status without fetching remotes, refusing busy or protected checkout paths. */
  async function inspect(target: WorktreeCleanupTarget) {
    const environmentId = target.projectRef.environmentId;
    if (
      !supportsForkWorktrees(readEnvironment(environmentId)?.serverConfig?.environment.capabilities)
    )
      throw new Error(
        "Update this environment to a compatible Fork server before managing worktrees.",
      );
    if (!readEnvironmentScope(environmentId, AuthSourceControlWriteScope)) {
      throw new Error(`This connection cannot remove ${target.name}.`);
    }
    const projectRoots = readProjects()
      .filter((project) => project.environmentId === environmentId)
      .map((project) => project.workspaceRoot);
    if (worktreeContainsProject(target.path, projectRoots)) {
      throw new Error(`${target.name} contains a project checkout and cannot be removed.`);
    }
    const running = readThreadShells().some(
      (thread) =>
        thread.environmentId === environmentId &&
        thread.worktreePath !== null &&
        normalizeProjectPathForComparison(thread.worktreePath) ===
          normalizeProjectPathForComparison(target.path) &&
        (isThreadWorkspaceBusy(thread) || isWorktreeThreadRunning(thread.source)),
    );
    if (running) throw new Error(`An agent is running in ${target.name}. Stop it before cleanup.`);
    const refs = await readRefs({
      environmentId,
      input: { cwd: target.projectCwd, refresh: true },
    });
    if (refs._tag === "Failure") throw new Error(`Unable to verify ${target.name}.`);
    const ref = refs.value.refs.find(
      (entry) =>
        entry.worktreePath !== null &&
        normalizeProjectPathForComparison(entry.worktreePath) ===
          normalizeProjectPathForComparison(target.path),
    );
    if (!ref || ref.current) throw new Error(`${target.name} is no longer a removable worktree.`);
    if (
      refs.value.mainWorktreePath !== undefined &&
      refs.value.mainWorktreePath !== null &&
      normalizeProjectPathForComparison(refs.value.mainWorktreePath) ===
        normalizeProjectPathForComparison(target.path)
    )
      throw new Error(`${target.name} is the repository's main checkout and cannot be removed.`);
    const capabilities = readEnvironment(environmentId)?.serverConfig?.environment.capabilities;
    if (capabilities?.fork?.worktrees?.cleanupStatus !== true)
      throw new Error("Update this Fork server to inspect cleanup protection before deletion.");
    const protectionResult = await executeAtomQuery(
      registry,
      vcsEnvironment.worktreeCleanupStatus({
        environmentId,
        input: { projectId: target.projectRef.projectId, worktreePaths: [target.path] },
      }),
      { refresh: true, reportFailure: false },
    );
    const protection =
      protectionResult._tag === "Success"
        ? protectionResult.value.worktrees.find(
            (entry) =>
              normalizeProjectPathForComparison(entry.worktreePath) ===
              normalizeProjectPathForComparison(target.path),
          )
        : undefined;
    if (!protection || protection.status === "unavailable")
      throw new Error(`Unable to check cleanup protection in ${target.name}.`);
    const status = await refreshStatus({
      environmentId,
      input: { cwd: target.path, localOnly: true },
    });
    if (status._tag === "Failure" || "omitted" in status.value || !status.value.isRepo)
      throw new Error(`Unable to check uncommitted changes in ${target.name}.`);
    const uncommittedFiles = Math.max(
      status.value.workingTree.files.length,
      Number(status.value.hasWorkingTreeChanges),
    );
    const measurement = measurements.get(worktreeCleanupKey(target));
    return {
      target,
      uncommittedFiles,
      protectedChanges: protection.status === "dirty",
      protectionReason: protection.reason,
      keepWhen: protection.keepWhen,
      reclaimableBytes: measurement?.error ? null : (measurement?.bytes ?? null),
    };
  }

  /** Keep failed targets selected; a Git refusal never causes an automatic force-removal retry. */
  async function clean(targets: readonly WorktreeCleanupTarget[]) {
    if (inFlight.current || targets.length === 0) return;
    inFlight.current = true;
    setPending(true);
    const operation = runWorktreeBulkCleanup(targets, {
      inspect,
      confirm: async (inspections) => {
        const dirty = inspections.filter((inspection) => inspection.protectedChanges);
        const space = summarizeWorktreeBytes(
          inspections.map((inspection) => inspection.reclaimableBytes),
        );
        const targetLabel = `${inspections.length} ${inspections.length === 1 ? "worktree" : "worktrees"}`;
        const title =
          dirty.length > 0
            ? "Remove worktrees with protected local changes?"
            : `Remove ${targetLabel}?`;
        const warning =
          dirty.length > 0
            ? `${dirty.length} selected ${dirty.length === 1 ? "worktree has" : "worktrees have"} local changes protected by your cleanup policy. Continuing permanently deletes those changes.\n\n`
            : "";
        const estimate =
          space.knownCount === 0
            ? "Space estimate unavailable."
            : space.unknownCount > 0
              ? `Known space estimate: ${formatBytes(space.bytes)}. Some sizes are unavailable.`
              : `Estimated space to reclaim: ${formatBytes(space.bytes)}.`;
        return (
          (await requestConfirmDialog(
            `${title}\n${warning}${estimate}\n\nDeletion removes each entire directory, including untracked and ignored files.\nBranches and thread history are kept.`,
            {
              variant: "destructive",
              confirmLabel: gt`Remove ${{ targetLabel }}`,
              details: createElement(WorktreeConfirmationList, {
                worktrees: inspections.map(({ target, protectedChanges, protectionReason }) => ({
                  key: worktreeCleanupKey(target),
                  name: target.name,
                  path: target.path,
                  warning: protectedChanges
                    ? (protectionReason ?? "Local changes protected by your cleanup policy")
                    : null,
                })),
              }),
            },
          )) ?? false
        );
      },
      remove: async (target, force) => {
        const removed = await removeWorktree({
          environmentId: target.projectRef.environmentId,
          input: { cwd: target.projectCwd, path: target.path, force },
        });
        if (removed._tag === "Failure")
          throw new Error(
            `Git could not remove ${target.name}. It may be locked or have changed since confirmation.`,
          );
      },
      onRemoved: (target) => {
        onRemoved(target);
      },
    });
    await operation
      .then((outcome) => {
        if (!outcome.cancelled) {
          toastManager.add({
            type: outcome.failures.length > 0 ? "error" : "success",
            title: `${outcome.removed.length} ${outcome.removed.length === 1 ? "worktree" : "worktrees"} removed${outcome.failures.length > 0 ? `, ${outcome.failures.length} kept` : ""}`,
            description: outcome.failures[0]?.message ?? gt`Branches and thread history were kept.`,
          });
        }
      })
      .catch((cause: unknown) => {
        toastManager.add({
          type: "error",
          title: gt`Cleanup could not proceed`,
          description:
            cause instanceof Error ? cause.message : gt`Unable to check the selected worktrees.`,
        });
      })
      .finally(() => {
        inFlight.current = false;
        setPending(false);
      });
  }

  return { pending, clean };
}
