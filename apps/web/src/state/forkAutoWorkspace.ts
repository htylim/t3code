import { createEnvironmentRpcCommand } from "@t3tools/client-runtime/state/runtime";
import { WS_METHODS } from "@t3tools/contracts/rpc";
import * as Atom from "effect/reactivity/Atom";

import { connectionAtomRuntime } from "../connection/runtime";

/** The route key of the thread whose send is waiting on the Auto workspace answer, if any. */
export const autoWorkspaceChoosingThreadKeyAtom = Atom.make<string | null>(null);

/** Asks an environment whether a new thread's first prompt needs its own worktree. */
export const decideAutoWorkspace = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:fork:auto-workspace-decide",
  tag: WS_METHODS.forkAutoWorkspaceDecide,
});
