import * as Effect from "effect/Effect";
import * as Schedule from "effect/Schedule";
import * as Semaphore from "effect/Semaphore";

import * as OpenCodeRuntime from "../OpenCodeRuntime.ts";

const RELOAD_REQUEST_TIMEOUT = "5 seconds";
const CATALOG_POLL = "500 millis";
// Plugins end model discovery about 1.5 seconds after their location boots; poll about 3 seconds.
const DISCOVERY_POLLS = 6;
const RELOAD_POLLS = 10;

/**
 * Session parts the recovery uses. `readModels` refreshes what `isListed` and `hasListedModels`
 * check and never fails. `reloadLocations` runs every location's plugins again; `canReload` says
 * no other work on the server can break.
 */
export interface MissingModelRecoveryHooks<ReloadError> {
  readonly hasListedModels: (directory: string) => boolean;
  readonly isListed: (directory: string, modelSlug: string) => boolean;
  readonly readModels: (directory: string) => Effect.Effect<void>;
  readonly reloadLocations: Effect.Effect<void, ReloadError>;
  readonly canReload: () => boolean;
}

/**
 * Fork: a cold location lists models before its plugins end discovery, and a plugin whose discovery
 * fails keeps its models out until the server stops. Before a turn, wait for discovery, then reload
 * when safe so the plugin runs again in a warm process. Never fails; OpenCode still rejects.
 */
export const makeMissingModelRecovery = Effect.fn("OpenCode2MissingModelRecovery.make")(function* <
  ReloadError,
>(hooks: MissingModelRecoveryHooks<ReloadError>) {
  // Turns that start together share one reload instead of reloading in turn.
  const reloading = yield* Semaphore.make(1);

  const readUntilListed = (directory: string, modelSlug: string, polls: number) =>
    hooks.readModels(directory).pipe(
      Effect.repeat({
        until: () => hooks.isListed(directory, modelSlug),
        schedule: Schedule.spaced(CATALOG_POLL),
        times: polls,
      }),
      Effect.map(() => hooks.isListed(directory, modelSlug)),
    );

  const recover = Effect.fn("OpenCode2MissingModelRecovery.recover")(function* (
    directory: string,
    modelSlug: string,
  ) {
    // A turn that held the permit before this one may have listed the model already.
    if (hooks.isListed(directory, modelSlug)) return;
    if (yield* readUntilListed(directory, modelSlug, DISCOVERY_POLLS)) return;
    // With no models listed there is nothing to compare; OpenCode decides when it gets the prompt.
    if (!hooks.hasListedModels(directory) || !hooks.canReload()) return;
    yield* Effect.logWarning("OpenCode does not list the selected model; reloading.", {
      modelSlug,
      directory,
    });
    yield* hooks.reloadLocations.pipe(
      Effect.timeout(RELOAD_REQUEST_TIMEOUT),
      Effect.ignore({ log: true }),
    );
    if (!(yield* readUntilListed(directory, modelSlug, RELOAD_POLLS))) {
      yield* Effect.logWarning("OpenCode still does not list the selected model.", {
        modelSlug,
        directory,
      });
    }
  }, reloading.withPermit);

  return (directory: string, modelSlug: string): Effect.Effect<void> => {
    // A malformed slug can never be listed; the caller rejects it without a wait.
    if (OpenCodeRuntime.parseOpenCodeModelSlug(modelSlug) === null) return Effect.void;
    if (hooks.isListed(directory, modelSlug)) return Effect.void;
    return recover(directory, modelSlug);
  };
});
