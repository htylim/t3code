import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import type { ProviderAgentSourceThread } from "@t3tools/client-runtime/operations";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { ThreadId, type EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProviderAgentName } from "@t3tools/contracts/providerAgent";
import { useGT, useMessages } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import { uuidv4 } from "../../lib/uuid";
import { threadEnvironment } from "../../state/threads";
import { useAtomCommand } from "../../state/use-atom-command";
import { waitForThreadShell } from "./threadForkNavigation";
import { useOpenLinkedThread } from "./useOpenLinkedThread";

/**
 * Starts a `/agent <name>` thread in the source thread's project and checkout, and opens it.
 * A non-empty `prompt` becomes its first message. Resolves false when it did not start.
 */
export function useStartProviderAgentThread() {
  const gt = useGT();
  const messages = useMessages();
  const launchProviderAgentThread = useAtomCommand(threadEnvironment.launchProviderAgentThread, {
    reportFailure: false,
  });
  const openLinkedThread = useOpenLinkedThread();
  return async (input: {
    readonly environmentId: EnvironmentId;
    readonly sourceThread: ProviderAgentSourceThread;
    readonly agentName: ProviderAgentName;
    readonly prompt: string;
  }): Promise<boolean> => {
    const targetThreadId = ThreadId.make(uuidv4());
    const launch = await launchProviderAgentThread({
      environmentId: input.environmentId,
      input: {
        targetThreadId,
        sourceThread: input.sourceThread,
        providerAgentName: input.agentName,
        creationSource: "mobile",
        ...(input.prompt.length === 0 ? {} : { initialMessageText: input.prompt }),
      },
    });
    if (launch._tag === "Failure") {
      if (!isAtomCommandInterrupted(launch)) {
        Dialog.alert(
          gt`Agent thread not started`,
          errorDisplayMessage(squashAtomCommandFailure(launch), messages) ??
            gt`Could not start the agent thread.`,
        );
      }
      return false;
    }
    // The thread screen needs the new thread's shell, which arrives on the live feed.
    await waitForThreadShell(scopeThreadRef(input.environmentId, targetThreadId));
    openLinkedThread({ environmentId: input.environmentId, threadId: targetThreadId });
    return true;
  };
}
