import * as Schema from "effect/Schema";
import { ProjectId } from "./baseSchemas.ts";
import { ThreadEnvMode } from "./environment.ts";
import type { ForkCapabilities } from "./forkWorktrees.ts";

/** The server reads no more of a first prompt than this, so a client need not send more. */
export const FORK_AUTO_WORKSPACE_PROMPT_LIMIT = 16_000;

/** A new thread's first prompt, for the server to judge where the thread should start. */
export const ForkAutoWorkspaceDecideInput = Schema.Struct({
  projectId: ProjectId,
  firstPrompt: Schema.String.check(Schema.isMaxLength(FORK_AUTO_WORKSPACE_PROMPT_LIMIT)),
});
export type ForkAutoWorkspaceDecideInput = typeof ForkAutoWorkspaceDecideInput.Type;

export const ForkAutoWorkspaceDecideResult = Schema.Struct({ envMode: ThreadEnvMode });
export type ForkAutoWorkspaceDecideResult = typeof ForkAutoWorkspaceDecideResult.Type;

/** The parts of a server's config that decide whether Auto can apply to its new threads. */
export interface ForkAutoWorkspaceServerConfig {
  readonly environment: {
    readonly capabilities: {
      readonly fork?: ForkCapabilities | undefined;
      readonly createWorktreeAhead?: boolean | undefined;
    };
  };
  readonly settings: { readonly fastWorktreeCheckout: boolean };
}

/**
 * Whether this server starts a worktree as the user types the first message. That happens before
 * Auto could decide against a worktree, so Auto is not offered there.
 */
export function preparesWorktreesWhileTyping(
  config: ForkAutoWorkspaceServerConfig | null | undefined,
): boolean {
  return (
    config?.settings.fastWorktreeCheckout === true &&
    config.environment.capabilities.createWorktreeAhead === true
  );
}

/** Clients offer the Auto workspace only to a server that can make the choice. */
export function supportsForkAutoWorkspace(
  config: ForkAutoWorkspaceServerConfig | null | undefined,
): boolean {
  return (
    config?.environment.capabilities.fork?.autoWorkspace === true &&
    !preparesWorktreesWhileTyping(config)
  );
}
