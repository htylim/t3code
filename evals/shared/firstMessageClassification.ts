import * as NodeServices from "@effect/platform-node/NodeServices";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import type { TextGenerationError } from "@t3tools/contracts/git";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import { CodexSettings } from "@t3tools/contracts/settings";
import type { ProviderTextGeneration } from "@t3tools/provider-core/server/textGeneration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as CodexTextGeneration from "../../apps/server/src/textGeneration/CodexTextGeneration.ts";
import * as ServerConfig from "../../apps/server/src/config.ts";

/** One first message of a new thread, and the answer the model must give for it. */
export interface FirstMessageCase {
  readonly id: string;
  readonly project: string;
  readonly directory?: string;
  readonly message: string;
  readonly expected: string;
}

export interface FirstMessageClassificationEval {
  readonly name: string;
  readonly cases: ReadonlyArray<FirstMessageCase>;
  /** Asks the text generation under test about one case and returns its answer as text. */
  readonly classify: (request: {
    readonly generation: ProviderTextGeneration;
    readonly fixture: FirstMessageCase;
    readonly cwd: string;
    readonly modelSelection: ModelSelection;
  }) => Effect.Effect<string, TextGenerationError>;
}

const decodeSettings = Schema.decodeEffect(CodexSettings);
const encodeReport = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/**
 * Runs each case once through the Text Generation of a signed-in Codex home.
 *
 * It writes `results.json` to `--out` and fails when a case gets another answer than expected.
 */
export function runFirstMessageClassificationEval(
  evaluation: FirstMessageClassificationEval,
): void {
  const command = Command.make(
    evaluation.name,
    {
      model: Flag.String("model"),
      home: Flag.String("home"),
      out: Flag.String("out"),
      scenario: Flag.String("case").pipe(Flag.optional),
    },
    Effect.fn("FirstMessageClassification.evaluate")(function* ({ model, home, out, scenario }) {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "t3-first-message-eval-" });
      const generation = yield* CodexTextGeneration.makeCodexTextGeneration(
        yield* decodeSettings({ homePath: home }),
      );
      const modelSelection: ModelSelection = {
        instanceId: ProviderInstanceId.make("codex_personal"),
        model,
        options: [{ id: "reasoningEffort", value: "low" }],
      };
      const results = [];
      for (const fixture of evaluation.cases) {
        if (Option.isSome(scenario) && fixture.id !== scenario.value) continue;
        const cwd = path.join(root, fixture.directory ?? fixture.project);
        yield* fs.makeDirectory(cwd, { recursive: true });
        const actual = yield* evaluation.classify({ generation, fixture, cwd, modelSelection });
        results.push({
          id: fixture.id,
          expected: fixture.expected,
          actual,
          passed: actual === fixture.expected,
        });
      }
      yield* fs.makeDirectory(out, { recursive: true });
      yield* fs.writeFileString(
        path.join(out, "results.json"),
        yield* encodeReport({ model, results }),
      );
      const passed = results.filter((entry) => entry.passed).length;
      yield* Effect.log(`${passed}/${results.length} cases passed`);
      if (!results.length || passed !== results.length)
        return yield* Effect.fail(`${evaluation.name} evaluation failed.`);
    }),
  );

  Command.run(command, { version: "1" }).pipe(
    Effect.provide(
      ServerConfig.layerTest("/tmp", { prefix: "t3-first-message-eval-state-" }).pipe(
        Layer.provideMerge(NodeServices.layer),
      ),
    ),
    Effect.scoped,
    NodeRuntime.runMain,
  );
}
