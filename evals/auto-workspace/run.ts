import * as Effect from "effect/Effect";
import { runFirstMessageClassificationEval } from "../shared/firstMessageClassification.ts";
import { cases } from "./cases.ts";

if (import.meta.main) {
  runFirstMessageClassificationEval({
    name: "auto-workspace",
    cases,
    classify: ({ generation, fixture, cwd, modelSelection }) =>
      generation
        .generateWorkspaceChoice({ cwd, message: fixture.message, modelSelection })
        .pipe(Effect.map(({ needsWorktree }) => (needsWorktree ? "worktree" : "checkout"))),
  });
}
