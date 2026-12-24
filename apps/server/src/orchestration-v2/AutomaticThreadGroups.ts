import { CommandId } from "@t3tools/contracts/baseSchemas";
import { type OrchestrationV2Run, ThreadGroup } from "@t3tools/contracts/orchestrationV2";
import { randomUuidV4 } from "@t3tools/provider-core/server/randomUuid";
import * as KeyedLock from "@t3tools/shared/KeyedLock";
import * as NodeSqliteClient from "@t3tools/shared/nodeSqliteClient";
import { resolveProjectSettings } from "@t3tools/shared/projectSettings";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as Stream from "effect/Stream";

import { forkParked } from "../serverActivation.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as TextGeneration from "../textGeneration/TextGeneration.ts";
import * as EventSink from "./EventSink.ts";
import * as ProjectStore from "./ProjectStore.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";

const decodeGroup = Schema.decodeEffect(ThreadGroup);

/** Native groups live on their members. Read just one ID instead of building the whole sidebar. */
const groupForName = Effect.fn("AutomaticThreadGroups.groupForName")(function* (name: string) {
  const sql = yield* SqlClient.SqlClient;
  const [existing] = yield* sql<{ id: string }>`
    SELECT json_extract(payload_json, '$.group.id') AS id
    FROM orchestration_v2_projection_threads
    WHERE deleted_at IS NULL AND json_extract(payload_json, '$.group.name') = ${name}
    ORDER BY archived_at IS NOT NULL, updated_at DESC, thread_id
    LIMIT 1
  `.pipe(NodeSqliteClient.readOnly);
  return yield* decodeGroup({
    name,
    id: existing?.id ?? (yield* randomUuidV4),
  });
});

/** Start one independent classification per first run. Only group lookup and assignment serialize. */
export const makeClassifier = Effect.gen(function* () {
  const threads = yield* ThreadManagement.ThreadManagementService;
  const projects = yield* ProjectStore.ProjectStoreV2;
  const settings = yield* ServerSettings.ServerSettingsService;
  const generation = yield* TextGeneration.TextGeneration;
  const names = yield* KeyedLock.make<string>();

  return Effect.fn("AutomaticThreadGroups.classify")(
    function* (run: OrchestrationV2Run) {
      if (run.ordinal !== 1) return;
      const initial = yield* settings.getSettings;
      const rules = initial.forkThreadGroupRules;
      if (!initial.threadGroupsEnabled || rules.length === 0) return;

      const { threadId } = run;
      const { thread, messages } = yield* threads.getThreadRecords(threadId, ["messages"], {
        messageIds: [run.userMessageId],
      });
      const message = messages[0];
      if (
        thread.createdBy !== "user" ||
        thread.group !== undefined ||
        thread.archivedAt !== null ||
        thread.deletedAt !== null ||
        thread.forkedFrom !== null ||
        thread.lineage.parentThreadId !== null ||
        thread.delegatedFrom ||
        thread.workflowRun ||
        thread.handoff ||
        thread.historyOrigin === "v1_import" ||
        message?.createdBy !== "user" ||
        message.role !== "user" ||
        message.scheduledTaskId ||
        message.senderThreadId ||
        message.linkedSender ||
        message.workflowScript
      ) {
        return;
      }
      const project = yield* projects.get(thread.projectId);
      if (Option.isNone(project)) return;
      const { rule } = yield* generation
        .generateThreadGroup({
          projectId: thread.projectId,
          projectTitle: project.value.title,
          cwd: project.value.workspaceRoot,
          message: message.text,
          rules,
          modelSelection: resolveProjectSettings(initial, thread.projectId).settings
            .textGenerationModelSelection,
        })
        .pipe(Effect.timeout("20 seconds"));
      const selected = rules.find((_, index) => String(index + 1) === rule);
      if (!selected) return;

      yield* names.withLock(
        selected.name,
        Effect.gen(function* () {
          const current = yield* settings.getSettings;
          if (!current.threadGroupsEnabled || !Equal.equals(current.forkThreadGroupRules, rules)) {
            return;
          }
          const group = yield* groupForName(selected.name);
          yield* threads.dispatch({
            type: "thread.group.set",
            commandId: CommandId.make(`auto-group:${threadId}`),
            threadId,
            group,
            expectedGroup: null,
            automaticPlacement: true,
          });
        }),
      );
    },
    Effect.catchCause(() => Effect.logDebug("Skipped automatic thread grouping")),
  );
});

/** Subscribe from the current sequence only. Restarts must never reclassify old threads. */
export const layer = Layer.effectDiscard(
  Effect.gen(function* () {
    const events = yield* EventSink.EventSinkV2;
    const classify = yield* makeClassifier;
    yield* forkParked(
      Effect.gen(function* () {
        const afterSequence = yield* events.latestSequence();
        yield* events
          .stream({ afterSequence, eventType: "run.created" })
          .pipe(
            Stream.runForEach(({ event }) =>
              event.type === "run.created" && event.payload.ordinal === 1
                ? Effect.forkScoped(classify(event.payload))
                : Effect.void,
            ),
          );
      }).pipe(Effect.catchCause(() => Effect.logWarning("Automatic thread grouping stopped"))),
    );
  }),
);
