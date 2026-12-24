import { msg, useMessages } from "gt-react";
import { useNavigate } from "@tanstack/react-router";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ProviderAgentSourceThread } from "@t3tools/client-runtime/operations";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProviderAgentName } from "@t3tools/contracts/providerAgent";
import { newThreadId } from "~/lib/utils";

import { buildThreadRouteParams } from "../../threadRoutes";
import { threadEnvironment } from "../../state/threads";
import { useAtomCommand } from "../../state/use-atom-command";

export interface ProviderAgentThreadRequest {
  readonly agentName: ProviderAgentName;
  /** Sent as the new thread's first message when not empty. */
  readonly prompt: string;
}

/**
 * Starts `/agent <name>` threads from the thread or new-thread draft on screen, or offers none
 * when `sourceThread` is null. `start` resolves true after it opens the new thread. With an
 * `unavailableReason`, `start` reports it and resolves false, so the command stays typed.
 */
export function useProviderAgentThread(input: {
  readonly environmentId: EnvironmentId;
  readonly sourceThread: ProviderAgentSourceThread | null;
  readonly unavailableReason: string | null;
  readonly onError: (message: string) => void;
}) {
  const navigate = useNavigate();
  const messages = useMessages();
  const launchProviderAgentThread = useAtomCommand(threadEnvironment.launchProviderAgentThread, {
    reportFailure: false,
  });
  const start = async (request: ProviderAgentThreadRequest): Promise<boolean> => {
    if (input.sourceThread === null) return false;
    if (input.unavailableReason !== null) {
      input.onError(input.unavailableReason);
      return false;
    }
    const targetThreadId = newThreadId();
    const launch = await launchProviderAgentThread({
      environmentId: input.environmentId,
      input: {
        targetThreadId,
        sourceThread: input.sourceThread,
        providerAgentName: request.agentName,
        ...(request.prompt.length === 0 ? {} : { initialMessageText: request.prompt }),
      },
    });
    if (launch._tag === "Failure") {
      if (!isAtomCommandInterrupted(launch)) {
        const error = squashAtomCommandFailure(launch);
        input.onError(
          thrownErrorMessage(error, messages) ?? messages(msg("Could not start the agent thread.")),
        );
      }
      return false;
    }
    await navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(scopeThreadRef(input.environmentId, targetThreadId)),
    });
    return true;
  };
  return { available: input.sourceThread !== null, start };
}
