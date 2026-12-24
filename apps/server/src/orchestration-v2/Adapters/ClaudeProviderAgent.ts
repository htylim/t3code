import type { ProviderAgentName } from "@t3tools/contracts/providerAgent";
import * as Effect from "effect/Effect";
import type * as FileSystem from "effect/FileSystem";
import type * as Path from "effect/Path";
import * as Schema from "effect/Schema";

/**
 * What a Claude session needs to run as a main-thread agent, like `claude --agent <name>`.
 * `projectConfigRoot` is set when `cwd` is a git worktree: Claude then reads the agent, its hooks
 * and the project settings from that checkout, whose trust it already knows.
 */
export interface ClaudeProviderAgent {
  readonly name: ProviderAgentName;
  readonly projectConfigRoot: string | undefined;
}

export class ClaudeProviderAgentUntrustedFolderError extends Schema.TaggedError<ClaudeProviderAgentUntrustedFolderError>()(
  "ClaudeProviderAgentUntrustedFolderError",
  {
    agentName: Schema.String,
    folder: Schema.String,
    claudeConfigFile: Schema.String,
  },
) {
  override get message(): string {
    return `T3 Code did not start the ${this.agentName} agent: Claude skips an agent's hooks when its folder is not trusted, and ${this.folder} is not trusted in ${this.claudeConfigFile}. Run Claude Code in that folder once with this provider's config and accept the trust dialog, then try again.`;
  }
}

export class ClaudeProviderAgentNotFoundError extends Schema.TaggedError<ClaudeProviderAgentNotFoundError>()(
  "ClaudeProviderAgentNotFoundError",
  { agentName: Schema.String },
) {
  override get message(): string {
    return `Claude has no agent named ${this.agentName} in this folder or in the provider's config. Check the name, or add the agent to .claude/agents.`;
  }
}

const ClaudeGlobalConfigTrust = Schema.Struct({
  projects: Schema.optional(
    Schema.Record(
      Schema.String,
      Schema.Struct({ hasTrustDialogAccepted: Schema.optional(Schema.Unknown) }),
    ),
  ),
});
const decodeClaudeGlobalConfigTrust = Schema.decodeUnknownEffect(
  Schema.fromJsonString(ClaudeGlobalConfigTrust),
);

/**
 * Finds the main checkout of a git worktree from the `.git` file in `cwd`.
 * Returns undefined for a main checkout, a submodule, or a folder outside git.
 */
const findMainCheckoutOfWorktree = Effect.fn("findMainCheckoutOfWorktree")(function* (input: {
  readonly cwd: string;
  readonly fileSystem: FileSystem.FileSystem;
  readonly path: Path.Path;
}) {
  const { fileSystem, path } = input;
  // A worktree's `.git` is a file that names its git directory; a main checkout's is a folder.
  const dotGitText = yield* fileSystem
    .readFileString(path.join(input.cwd, ".git"))
    .pipe(Effect.orElseSucceed(() => ""));
  const gitDirectoryMatch = /^gitdir:\s*(.+)$/m.exec(dotGitText);
  if (gitDirectoryMatch?.[1] === undefined) return undefined;
  const gitDirectory = path.resolve(input.cwd, gitDirectoryMatch[1].trim());
  // Only a worktree's git directory has `commondir`, which names the main `.git` folder.
  const commonDirectoryText = yield* fileSystem
    .readFileString(path.join(gitDirectory, "commondir"))
    .pipe(Effect.orElseSucceed(() => ""));
  if (commonDirectoryText.trim().length === 0) return undefined;
  return path.dirname(path.resolve(gitDirectory, commonDirectoryText.trim()));
});

/**
 * Tells whether Claude's global config marks `folder` as trusted, the way Claude checks it
 * before it runs a main-thread agent's frontmatter hooks. Only the exact folder counts.
 */
const isFolderTrustedByClaude = Effect.fn("isFolderTrustedByClaude")(function* (input: {
  readonly folder: string;
  readonly claudeConfigFile: string;
  readonly fileSystem: FileSystem.FileSystem;
}) {
  const configText = yield* input.fileSystem
    .readFileString(input.claudeConfigFile)
    .pipe(Effect.orElseSucceed(() => "{}"));
  const config = yield* decodeClaudeGlobalConfigTrust(configText).pipe(
    Effect.orElseSucceed(() => ({ projects: undefined })),
  );
  // Claude keys projects by real path (for example /private/tmp, not /tmp, on macOS).
  const realFolder = yield* input.fileSystem
    .realPath(input.folder)
    .pipe(Effect.orElseSucceed(() => input.folder));
  for (const folderKey of new Set([input.folder, realFolder])) {
    if (config.projects?.[folderKey]?.hasTrustDialogAccepted === true) return true;
  }
  return false;
});

/**
 * Prepares a thread's main-thread agent before Claude starts, and refuses an agent whose hooks
 * Claude would skip. Returns undefined for a thread without an agent.
 */
export const prepareClaudeProviderAgent = Effect.fn("prepareClaudeProviderAgent")(
  function* (input: {
    readonly agentName: ProviderAgentName | undefined;
    readonly cwd: string | null;
    /** The provider instance's CLAUDE_CONFIG_DIR, when it sets one. */
    readonly claudeConfigDirectory: string | undefined;
    readonly homeDirectory: string;
    readonly fileSystem: FileSystem.FileSystem;
    readonly path: Path.Path;
  }) {
    if (input.agentName === undefined) return undefined;
    const cwd = input.cwd ?? input.homeDirectory;
    const projectConfigRoot = yield* findMainCheckoutOfWorktree({
      cwd,
      fileSystem: input.fileSystem,
      path: input.path,
    });
    const trustFolder = projectConfigRoot ?? cwd;
    // Claude reads `.claude.json` from CLAUDE_CONFIG_DIR when set, otherwise from the home folder.
    const claudeConfigFile = input.path.join(
      input.claudeConfigDirectory ?? input.homeDirectory,
      ".claude.json",
    );
    const trusted = yield* isFolderTrustedByClaude({
      folder: trustFolder,
      claudeConfigFile,
      fileSystem: input.fileSystem,
    });
    if (!trusted) {
      return yield* new ClaudeProviderAgentUntrustedFolderError({
        agentName: input.agentName,
        folder: trustFolder,
        claudeConfigFile,
      });
    }
    return { name: input.agentName, projectConfigRoot } satisfies ClaudeProviderAgent;
  },
);
