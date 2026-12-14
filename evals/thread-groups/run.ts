import * as NodeServices from "@effect/platform-node/NodeServices";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { CodexSettings, ProviderInstanceId } from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import { Command, Flag } from "effect/cli";
import * as CodexTextGeneration from "../../apps/server/src/textGeneration/CodexTextGeneration.ts";
import * as ServerConfig from "../../apps/server/src/config.ts";
import { cases, rules } from "./cases.ts";

const decodeSettings = Schema.decodeEffect(CodexSettings);
const encodeReport = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const command = Command.make(
  "thread-groups",
  {
    model: Flag.String("model"),
    home: Flag.String("home"),
    out: Flag.String("out"),
    scenario: Flag.String("case").pipe(Flag.optional),
  },
  Effect.fn("ThreadGroups.evaluate")(function* ({ model, home, out, scenario }) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const root = yield* fs.makeTempDirectoryScoped({ prefix: "t3-group-eval-" });
    const generation = yield* CodexTextGeneration.makeCodexTextGeneration(
      yield* decodeSettings({ homePath: home }),
    );
    const results = [];
    for (const fixture of cases) {
      if (Option.isSome(scenario) && fixture.id !== scenario.value) continue;
      const cwd = path.join(root, fixture.directory ?? fixture.project);
      yield* fs.makeDirectory(cwd, { recursive: true });
      const { rule } = yield* generation.generateThreadGroup({
        cwd,
        projectTitle: fixture.project,
        message: fixture.message,
        rules,
        modelSelection: {
          instanceId: ProviderInstanceId.make("codex_personal"),
          model,
          options: [{ id: "reasoningEffort", value: "low" }],
        },
      });
      results.push({
        id: fixture.id,
        expected: fixture.expected,
        actual: rule,
        passed: rule === fixture.expected,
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
      return yield* Effect.fail("Thread group evaluation failed.");
  }),
);

if (import.meta.main) {
  Command.run(command, { version: "1" }).pipe(
    Effect.provide(
      ServerConfig.layerTest("/tmp", { prefix: "t3-group-state-" }).pipe(
        Layer.provideMerge(NodeServices.layer),
      ),
    ),
    Effect.scoped,
    NodeRuntime.runMain,
  );
}
