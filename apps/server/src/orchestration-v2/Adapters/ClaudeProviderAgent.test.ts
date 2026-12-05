import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";

import {
  ClaudeProviderAgentUntrustedFolderError,
  prepareClaudeProviderAgent,
} from "./ClaudeProviderAgent.ts";

/** Makes a main checkout with one git worktree, and a Claude config home that trusts nothing. */
const makeCheckouts = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fileSystem.realPath(
    yield* fileSystem.makeTempDirectoryScoped({ prefix: "claude-provider-agent-" }),
  );
  const mainCheckout = path.join(root, "repo");
  const worktree = path.join(root, "repo-feature");
  const worktreeGitDirectory = path.join(mainCheckout, ".git", "worktrees", "repo-feature");
  yield* fileSystem.makeDirectory(worktreeGitDirectory, { recursive: true });
  yield* fileSystem.makeDirectory(worktree, { recursive: true });
  yield* fileSystem.writeFileString(
    path.join(worktree, ".git"),
    `gitdir: ${worktreeGitDirectory}\n`,
  );
  yield* fileSystem.writeFileString(path.join(worktreeGitDirectory, "commondir"), "../..\n");
  const configHome = path.join(root, "claude-config");
  yield* fileSystem.makeDirectory(configHome, { recursive: true });
  const trust = (folder: string) =>
    fileSystem.writeFileString(
      path.join(configHome, ".claude.json"),
      JSON.stringify({ projects: { [folder]: { hasTrustDialogAccepted: true } } }),
    );
  const prepare = (cwd: string) =>
    prepareClaudeProviderAgent({
      agentName: "security-watch",
      cwd,
      claudeConfigDirectory: configHome,
      homeDirectory: root,
      fileSystem,
      path,
    });
  return { mainCheckout, worktree, trust, prepare };
});

describe("prepareClaudeProviderAgent", () => {
  it.effect("runs a worktree's agent from its trusted main checkout", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { mainCheckout, worktree, trust, prepare } = yield* makeCheckouts;
        yield* trust(mainCheckout);
        const providerAgent = yield* prepare(worktree);
        assert.deepEqual(providerAgent, {
          name: "security-watch",
          projectConfigRoot: mainCheckout,
        });
      }),
    ).pipe(Effect.provide(NodeServices.layer)),
  );

  it.effect("refuses an agent whose folder Claude does not trust", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { mainCheckout, worktree, trust, prepare } = yield* makeCheckouts;
        // Trusting only the worktree is not enough: Claude reads the agent from the main checkout.
        yield* trust(worktree);
        const refusal = yield* prepare(worktree).pipe(Effect.flip);
        assert.instanceOf(refusal, ClaudeProviderAgentUntrustedFolderError);
        assert.equal(refusal.folder, mainCheckout);
      }),
    ).pipe(Effect.provide(NodeServices.layer)),
  );
});
