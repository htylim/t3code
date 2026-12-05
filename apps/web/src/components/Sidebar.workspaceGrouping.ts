import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import {
  withoutStraySpacers,
  type SidebarRowItemId,
  type SidebarRowLayout,
  type SidebarRowToken,
} from "./sidebar/sidebarRowLayout";

type WorkspaceThread = Pick<
  EnvironmentThreadShell,
  "environmentId" | "projectId" | "worktreePath" | "id" | "branch"
>;

/** Describe one thread's part of a shared workspace card. */
export interface SidebarWorkspaceRow {
  readonly position: "first" | "middle" | "last";
  readonly count: number;
  readonly threadKeys: readonly string[];
  readonly branch: string | null;
}

/** Keep physical projects and environments separate, even when their labels match. */
function workspaceGroupKey(thread: WorkspaceThread): string {
  return JSON.stringify([thread.environmentId, thread.projectId, thread.worktreePath]);
}

/** Resolve a card's current visible members without including matching workspaces in other sections. */
export function sidebarWorkspaceCardThreadKeys(input: {
  readonly threadKey: string;
  readonly threadsByKey: ReadonlyMap<string, WorkspaceThread>;
  readonly sectionsByThreadKey: ReadonlyMap<string, string>;
}): string[] {
  const anchorThread = input.threadsByKey.get(input.threadKey);
  const section = input.sectionsByThreadKey.get(input.threadKey);
  if (!anchorThread || section === undefined || section === "settled") return [];
  const groupKey = workspaceGroupKey(anchorThread);
  const threadKeys: string[] = [];
  for (const [threadKey, thread] of input.threadsByKey) {
    if (
      input.sectionsByThreadKey.get(threadKey) === section &&
      workspaceGroupKey(thread) === groupKey
    ) {
      threadKeys.push(threadKey);
    }
  }
  return threadKeys;
}

/** Collect a section's matching workspaces at their first thread, preserving member order. */
export function groupSidebarWorkspaceThreads<Thread extends WorkspaceThread>(
  threads: readonly Thread[],
  enabled: boolean,
): readonly (readonly Thread[])[] {
  if (!enabled) return threads.map((thread) => [thread]);
  const groups = new Map<string, Thread[]>();
  for (const thread of threads) {
    const groupKey = workspaceGroupKey(thread);
    const members = groups.get(groupKey);
    if (members) members.push(thread);
    else groups.set(groupKey, [thread]);
  }
  return Array.from(groups.values());
}

/** Describe only visible multi-thread cards so collapsed shelves retain ordinary single rows. */
export function sidebarWorkspaceRowPositions<Thread extends WorkspaceThread>(
  sections: readonly (readonly Thread[])[],
  enabled: boolean,
): ReadonlyMap<string, SidebarWorkspaceRow> {
  const positions = new Map<string, SidebarWorkspaceRow>();
  if (!enabled) return positions;
  for (const threads of sections) {
    for (const members of groupSidebarWorkspaceThreads(threads, true)) {
      if (members.length < 2) continue;
      const threadKeys = members.map((thread) =>
        scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id)),
      );
      const branch = members.find((thread) => thread.branch !== null)?.branch ?? null;
      for (const [index, thread] of members.entries()) {
        let position: SidebarWorkspaceRow["position"] = "middle";
        if (index === 0) position = "first";
        if (index === members.length - 1) position = "last";
        positions.set(scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id)), {
          position,
          count: members.length,
          threadKeys,
          branch,
        });
      }
    }
  }
  return positions;
}

/** Tell if two rows describe the same place in the same workspace card. */
function sameWorkspaceRow(left: SidebarWorkspaceRow, right: SidebarWorkspaceRow): boolean {
  return (
    left.position === right.position &&
    left.count === right.count &&
    left.branch === right.branch &&
    left.threadKeys.length === right.threadKeys.length &&
    left.threadKeys.every((threadKey, index) => threadKey === right.threadKeys[index])
  );
}

/**
 * Keep the previous row object for each thread whose card did not change. Rows are memoized
 * by prop identity, so a fresh but equal object would re-render every card member.
 *
 * Returns:
 *   `previousRows` itself when no row changed, so callers can store the result without looping.
 */
export function reuseUnchangedWorkspaceRows(
  previousRows: ReadonlyMap<string, SidebarWorkspaceRow>,
  nextRows: ReadonlyMap<string, SidebarWorkspaceRow>,
): ReadonlyMap<string, SidebarWorkspaceRow> {
  let changed = previousRows.size !== nextRows.size;
  const stableRows = new Map<string, SidebarWorkspaceRow>();
  for (const [threadKey, nextRow] of nextRows) {
    const previousRow = previousRows.get(threadKey);
    if (previousRow !== undefined && sameWorkspaceRow(previousRow, nextRow)) {
      stableRows.set(threadKey, previousRow);
    } else {
      stableRows.set(threadKey, nextRow);
      changed = true;
    }
  }
  return changed ? stableRows : previousRows;
}

/** Row items that every thread in a workspace card shares, so the card draws them once. */
const WORKSPACE_CARD_SHARED_ITEMS: ReadonlySet<SidebarRowItemId> = new Set<SidebarRowItemId>([
  "projectIcon",
  "projectName",
  "worktree",
  "environment",
  "branch",
]);

/** A workspace card's layout: `header` and `footer` lines draw once, `thread` on every thread. */
export interface SidebarWorkspaceCardLayout {
  readonly header: ReadonlyArray<ReadonlyArray<SidebarRowToken>>;
  readonly thread: ReadonlyArray<SidebarRowToken>;
  readonly footer: ReadonlyArray<ReadonlyArray<SidebarRowToken>>;
}

/**
 * Split a row layout for a workspace card. Shared items keep their lines: lines above the title's
 * become the header (with the title line's shared items), lines below become the footer. Every
 * other item moves to each thread's line, so a thread keeps its own status, links, and provider.
 */
export function splitWorkspaceCardLayout(layout: SidebarRowLayout): SidebarWorkspaceCardLayout {
  const lines = ["top", "middle", "bottom"] as const;
  const titleIndex = Math.max(
    0,
    lines.findIndex((line) => layout[line].some((token) => token.id === "title")),
  );
  const isShared = (token: SidebarRowToken) => WORKSPACE_CARD_SHARED_ITEMS.has(token.id);
  const sharedLine = (tokens: ReadonlyArray<SidebarRowToken>) =>
    withoutStraySpacers(tokens.filter((token) => token.id === "spacer" || isShared(token)));
  const threadItems = (tokens: ReadonlyArray<SidebarRowToken>) =>
    tokens.filter((token) => token.id !== "spacer" && !isShared(token));
  const hasItems = (tokens: ReadonlyArray<SidebarRowToken>) =>
    tokens.some((token) => token.id !== "spacer");

  const titleLineTokens = layout[lines[titleIndex]!];
  const header = lines.slice(0, titleIndex).map((line) => sharedLine(layout[line]));
  const titleLineShared = titleLineTokens.filter(isShared);
  if (titleLineShared.length > 0) {
    const lastHeaderLine = header.pop() ?? [];
    header.push([...lastHeaderLine, ...titleLineShared]);
  }
  const otherLines = lines.filter((_line, index) => index !== titleIndex);
  return {
    header: header.filter(hasItems),
    thread: [
      ...threadItems(titleLineTokens),
      ...otherLines.flatMap((line) => threadItems(layout[line])),
    ],
    footer: lines
      .slice(titleIndex + 1)
      .map((line) => sharedLine(layout[line]))
      .filter(hasItems),
  };
}
