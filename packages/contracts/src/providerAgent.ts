import * as Schema from "effect/Schema";
import type { ForkCapabilities } from "./forkWorktrees.ts";

/**
 * The name of a provider-defined agent that a thread's session runs as from its start, like
 * `claude --agent security-watch`. Only Claude supports it. Plugin agents use `plugin:agent`.
 */
export const ProviderAgentName = Schema.String.check(
  Schema.isPattern(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/),
);
export type ProviderAgentName = typeof ProviderAgentName.Type;
export const isProviderAgentName = Schema.is(ProviderAgentName);

/** Clients offer provider agents only to a server that will not drop the agent name. */
export function supportsForkProviderAgents(
  capabilities: { readonly fork?: ForkCapabilities | undefined } | null | undefined,
): boolean {
  return capabilities?.fork?.providerAgents === true;
}
