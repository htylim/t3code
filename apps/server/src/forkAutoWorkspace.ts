import type {
  ForkAutoWorkspaceDecideInput,
  ForkAutoWorkspaceDecideResult,
} from "@t3tools/contracts/forkAutoWorkspace";
import { resolveProjectSettings } from "@t3tools/shared/projectSettings";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";

import * as ProjectStore from "./orchestration-v2/ProjectStore.ts";
import * as ServerSettings from "./serverSettings.ts";
import * as TextGeneration from "./textGeneration/TextGeneration.ts";

const NEW_WORKTREE: ForkAutoWorkspaceDecideResult = { envMode: "worktree" };

/** Decides where an Auto thread starts, by asking the title model about its first prompt. */
export const make = Effect.gen(function* () {
  const settings = yield* ServerSettings.ServerSettingsService;
  const projects = yield* ProjectStore.ProjectStoreV2;
  const generation = yield* TextGeneration.TextGeneration;

  return {
    /**
     * Asks the title model whether the prompt needs a worktree.
     *
     * Returns:
     *   `local` when the model says no worktree is needed. `worktree` otherwise, which
     *   includes an empty prompt, an unknown project, a model failure and a timeout.
     */
    decide: Effect.fn("ForkAutoWorkspace.decide")(function* (
      input: ForkAutoWorkspaceDecideInput,
    ): Effect.fn.Return<ForkAutoWorkspaceDecideResult> {
      if (input.firstPrompt.trim().length === 0) return NEW_WORKTREE;
      const project = yield* projects.get(input.projectId).pipe(Effect.orElseSucceed(Option.none));
      if (Option.isNone(project)) return NEW_WORKTREE;
      const serverSettings = yield* settings.getSettings.pipe(Effect.option);
      if (Option.isNone(serverSettings)) return NEW_WORKTREE;
      return yield* generation
        .generateWorkspaceChoice({
          projectId: input.projectId,
          cwd: project.value.workspaceRoot,
          message: input.firstPrompt,
          modelSelection: resolveProjectSettings(serverSettings.value, input.projectId).settings
            .textGenerationModelSelection,
        })
        .pipe(
          Effect.timeout("20 seconds"),
          Effect.map(({ needsWorktree }): ForkAutoWorkspaceDecideResult =>
            needsWorktree ? NEW_WORKTREE : { envMode: "local" },
          ),
          Effect.tapError(() =>
            Effect.logWarning("Auto workspace got no answer; using a worktree"),
          ),
          Effect.orElseSucceed(() => NEW_WORKTREE),
        );
    }),
  };
});
