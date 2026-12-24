import * as Effect from "effect/Effect";
import { runFirstMessageClassificationEval } from "../shared/firstMessageClassification.ts";
import { cases, rules } from "./cases.ts";

if (import.meta.main) {
  runFirstMessageClassificationEval({
    name: "thread-groups",
    cases,
    classify: ({ generation, fixture, cwd, modelSelection }) =>
      generation
        .generateThreadGroup({
          cwd,
          projectTitle: fixture.project,
          message: fixture.message,
          rules,
          modelSelection,
        })
        .pipe(Effect.map(({ rule }) => rule)),
  });
}
