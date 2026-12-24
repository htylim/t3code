import { resolveLinkedThreadOpen } from "@t3tools/client-runtime/linked-thread";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { parseThreadLinkHref, threadLinkCandidates } from "@t3tools/shared/threadLinks";
import { useNavigate } from "@tanstack/react-router";

import { readThreadShell } from "../state/entities";
import { useConnectedEnvironmentIds, useEnvironmentIdentities } from "../state/environments";
import { useLinkedEnvironments } from "../state/peerLinks";
import { buildThreadRouteParams } from "../threadRoutes";
import { useOwnerWindow } from "./ownerWindow";
import { openLinkedThreadRead, resolveThreadOpenRoute } from "./sideChatPane";

/**
 * Opens a thread link clicked inside `sourceThreadRef`, and says whether it did.
 *
 * A thread on a machine this client is not connected to opens read-only through the source
 * thread's machine. Any other URL, and a thread on an unknown machine, is left for the caller to
 * open as an ordinary link.
 */
export function useOpenThreadLink(
  sourceThreadRef: ScopedThreadRef | undefined,
): (url: string) => boolean {
  const navigate = useNavigate();
  const ownerWindow = useOwnerWindow();
  const savedEnvironments = useEnvironmentIdentities();
  const connectedEnvironmentIds = useConnectedEnvironmentIds();
  const linkedEnvironments = useLinkedEnvironments(sourceThreadRef?.environmentId ?? null);

  return (url) => {
    const threadLink = parseThreadLinkHref(url);
    if (threadLink === null || sourceThreadRef === undefined) return false;

    const viaEnvironmentId = sourceThreadRef.environmentId;
    const candidates = threadLinkCandidates(threadLink, viaEnvironmentId);
    const targetThreadRef =
      candidates.find((candidate) => readThreadShell(candidate) !== null) ?? candidates[0]!;
    const { environmentId } = targetThreadRef;
    const isSaved = savedEnvironments.some((saved) => saved.environmentId === environmentId);
    const linkedLabel = linkedEnvironments.get(environmentId);
    const openMode = resolveLinkedThreadOpen({
      environmentId,
      viaEnvironmentId,
      own: isSaved ? { connected: connectedEnvironmentIds.includes(environmentId) } : undefined,
      linked: linkedLabel !== undefined,
    });

    if (openMode === "unavailable") return false;
    if (openMode === "linked" && linkedLabel !== undefined) {
      openLinkedThreadRead({
        panelRef: sourceThreadRef,
        target: { viaEnvironmentId, ...targetThreadRef, label: linkedLabel, title: null },
        intent: "primary",
        navigate,
      });
      return true;
    }
    const threadRoute = resolveThreadOpenRoute(
      targetThreadRef,
      readThreadShell(targetThreadRef),
      ownerWindow !== window,
    );
    void navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(threadRoute),
    });
    return true;
  };
}
