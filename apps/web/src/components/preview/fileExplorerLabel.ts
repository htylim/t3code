import type { FileManagerRevealKind } from "@t3tools/contracts/editor";
import type { ExecutionEnvironmentPlatformOs } from "@t3tools/contracts/environment";
import { mSource, msg } from "gt-react";
import type { MessageResolver } from "~/i18n/messages";
import type { ServerConfig } from "@t3tools/contracts/server";

/** Components pass `useMessages()` so labels follow a language switch. */
export function revealInFileExplorerLabel(
  platform: string,
  resolve: MessageResolver = mSource,
): string {
  const normalized = platform.toLowerCase();
  if (normalized.includes("mac")) return resolve(msg("Reveal in Finder"));
  if (normalized.includes("win")) return resolve(msg("Reveal in File Explorer"));
  return resolve(msg("Reveal in Files"));
}

export function revealInFileExplorerLabelForOs(
  os: ExecutionEnvironmentPlatformOs,
  resolve: MessageResolver = mSource,
): string {
  if (os === "darwin") return resolve(msg("Reveal in Finder"));
  if (os === "windows") return resolve(msg("Reveal in File Explorer"));
  return resolve(msg("Reveal in Files"));
}

export function revealInFileExplorerLabelForKind(
  kind: FileManagerRevealKind,
  resolve: MessageResolver = mSource,
): string {
  if (kind === "finder") return resolve(msg("Reveal in Finder"));
  if (kind === "file-explorer") return resolve(msg("Reveal in File Explorer"));
  return resolve(msg("Reveal in Files"));
}

/**
 * Names the server host's file manager. WSL reports Linux but reveals in Windows Explorer,
 * so the server's reveal kind wins over its OS.
 */
export function revealInFileExplorerLabelForServer(
  serverConfig: Pick<ServerConfig, "shellRevealInFileManagerKind" | "environment">,
  resolve: MessageResolver = mSource,
): string {
  return serverConfig.shellRevealInFileManagerKind === undefined
    ? revealInFileExplorerLabelForOs(serverConfig.environment.platform.os, resolve)
    : revealInFileExplorerLabelForKind(serverConfig.shellRevealInFileManagerKind, resolve);
}
