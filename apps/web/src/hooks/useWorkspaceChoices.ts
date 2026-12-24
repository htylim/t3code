import type { ScopedProjectRef } from "@t3tools/contracts/environment";
import type { OrchestrationV2ThreadShell } from "@t3tools/contracts/orchestrationV2";

import { useArchivedThreadSnapshots } from "../lib/archivedThreadsState";
import { isNamedWorktree } from "../namedWorktreeStore";
import { useThreadShellsForProjectRefs } from "../state/entities";
import { useEnvironmentQuery } from "../state/query";
import { vcsEnvironment } from "../state/vcs";
import { resolveWorktreeRows } from "../components/BranchToolbar.logic";

/** Share checked-out workspace choices between the composer menu and change dialog. */
export function useWorkspaceChoices(props: {
  projectRef: ScopedProjectRef;
  projectCwd: string;
  activeWorktreePath: string | null;
  activeBranch: string | null;
  includeUnnamed?: boolean;
}) {
  const refsQuery = useEnvironmentQuery(
    vcsEnvironment.listRefs({
      environmentId: props.projectRef.environmentId,
      input: { cwd: props.projectCwd, worktreesOnly: true },
    }),
  );
  const refs = refsQuery.data?.refs ?? [];
  const projectRefs = [props.projectRef];
  const liveThreads = useThreadShellsForProjectRefs(projectRefs);
  const archived = useArchivedThreadSnapshots([props.projectRef.environmentId]);
  const threads = (() => {
    const byId = new Map<string, OrchestrationV2ThreadShell>();
    for (const snapshot of archived.snapshots) {
      for (const thread of snapshot.snapshot.threads) {
        if (thread.projectId === props.projectRef.projectId) byId.set(thread.id, thread);
      }
    }
    for (const thread of liveThreads) byId.set(thread.id, thread.source);
    return [...byId.values()];
  })();
  const rows = resolveWorktreeRows({
    refs,
    threads: threads.map((thread) => ({
      worktreePath: thread.worktreePath,
      archivedAt: thread.archivedAt === null ? null : "archived",
      settledOverride: thread.settledOverride,
      relationshipToParent: thread.lineage.relationshipToParent,
      status: thread.status,
      pendingBackgroundTasks: thread.pendingBackgroundTasks,
    })),
    activeProjectCwd: props.projectCwd,
    activeWorktreePath: props.activeWorktreePath,
    activeBranch: props.activeBranch,
  })
    .map((row) => {
      const taskFolder = refsQuery.data?.taskFolders?.find(
        (folder) => folder.projectPath === row.worktreePath,
      );
      return taskFolder
        ? {
            ...row,
            dirName: taskFolder.root.split(/[\\/]/).at(-1) ?? row.dirName,
            rootPath: taskFolder.root,
          }
        : row;
    })
    .filter(
      (row) =>
        props.includeUnnamed ||
        row.worktreePath === props.activeWorktreePath ||
        isNamedWorktree(row.worktreePath),
    );
  const localRef = refs.find((ref) => ref.worktreePath === props.projectCwd);
  return { refsQuery, archived, threads, rows, localRef };
}
