import { it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as TestClock from "effect/testing/TestClock";
import { expect } from "vite-plus/test";

import { makeMissingModelRecovery } from "./missingModelRecovery.ts";

const DIRECTORY = "/work/project";
const NEON_SLUG = "litellm/gemini/gemini-4-neon";
const BUILT_IN_SLUG = "opencode/big-pickle";

/**
 * A fake OpenCode session. `knownCatalog` is what the adapter last read, by default one built-in
 * model. Reads add `serverCatalog`, plus Neon from read `neonFromRead` on. A reload adds
 * `slugsAfterReload` to the server.
 */
const makeFakeSession = (input: {
  readonly serverCatalog: ReadonlyArray<string>;
  readonly knownCatalog?: ReadonlyArray<string>;
  readonly neonFromRead?: number;
  readonly slugsAfterReload?: ReadonlyArray<string>;
  readonly canReload?: boolean;
}) => {
  const serverCatalog = new Set(input.serverCatalog);
  const knownCatalog = new Set(input.knownCatalog ?? [BUILT_IN_SLUG]);
  const calls = { readModels: 0, reloadLocations: 0 };
  const hooks = {
    hasListedModels: (_directory: string) => knownCatalog.size > 0,
    isListed: (_directory: string, modelSlug: string) => knownCatalog.has(modelSlug),
    readModels: (_directory: string) =>
      Effect.sync(() => {
        calls.readModels += 1;
        if (calls.readModels === input.neonFromRead) serverCatalog.add(NEON_SLUG);
        for (const slug of serverCatalog) knownCatalog.add(slug);
      }),
    reloadLocations: Effect.sync(() => {
      calls.reloadLocations += 1;
      for (const slug of input.slugsAfterReload ?? []) serverCatalog.add(slug);
    }),
    canReload: () => input.canReload ?? true,
  };
  return { hooks, calls, knownCatalog };
};

/** Runs a recovery while the test clock passes every catalog poll it can make. */
const recoverWithPolls = (recovery: Effect.Effect<void>) =>
  Effect.gen(function* () {
    const fiber = yield* recovery.pipe(Effect.forkChild);
    yield* TestClock.adjust("10 seconds");
    yield* Fiber.join(fiber);
  });

it.effect("does nothing when the model is already listed", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [NEON_SLUG] });
    session.knownCatalog.add(NEON_SLUG);
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recover(DIRECTORY, NEON_SLUG);

    expect(session.calls).toEqual({ readModels: 0, reloadLocations: 0 });
  }),
);

it.effect("does nothing for a malformed model slug", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [] });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recover(DIRECTORY, "not-a-provider-slug");

    expect(session.calls).toEqual({ readModels: 0, reloadLocations: 0 });
  }),
);

it.effect("skips the reload when a fresh catalog read lists the model", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [NEON_SLUG] });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recover(DIRECTORY, NEON_SLUG);

    expect(session.calls).toEqual({ readModels: 1, reloadLocations: 0 });
  }),
);

it.effect("waits for a cold location's plugins to list the model", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [], knownCatalog: [], neonFromRead: 3 });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recoverWithPolls(recover(DIRECTORY, NEON_SLUG));

    expect(session.calls).toEqual({ readModels: 3, reloadLocations: 0 });
    expect(session.knownCatalog.has(NEON_SLUG)).toBe(true);
  }),
);

it.effect("reloads when discovery ends without the model, then waits until it is listed", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [], slugsAfterReload: [NEON_SLUG] });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recoverWithPolls(recover(DIRECTORY, NEON_SLUG));

    expect(session.calls).toEqual({ readModels: 8, reloadLocations: 1 });
    expect(session.knownCatalog.has(NEON_SLUG)).toBe(true);
  }),
);

it.effect("does not reload when OpenCode lists no models", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({
      serverCatalog: [],
      knownCatalog: [],
      slugsAfterReload: [NEON_SLUG],
    });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recoverWithPolls(recover(DIRECTORY, NEON_SLUG));

    expect(session.calls).toEqual({ readModels: 7, reloadLocations: 0 });
  }),
);

it.effect("does not reload when other work could break", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({
      serverCatalog: [],
      slugsAfterReload: [NEON_SLUG],
      canReload: false,
    });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recoverWithPolls(recover(DIRECTORY, NEON_SLUG));

    expect(session.calls).toEqual({ readModels: 7, reloadLocations: 0 });
  }),
);

it.effect("gives up without failing when the model never appears", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [] });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recoverWithPolls(recover(DIRECTORY, NEON_SLUG));

    expect(session.calls).toEqual({ readModels: 18, reloadLocations: 1 });
    expect(session.knownCatalog.has(NEON_SLUG)).toBe(false);
  }),
);

it.effect("shares one reload between turns that start together", () =>
  Effect.gen(function* () {
    const session = makeFakeSession({ serverCatalog: [], slugsAfterReload: [NEON_SLUG] });
    const recover = yield* makeMissingModelRecovery(session.hooks);

    yield* recoverWithPolls(
      Effect.all([recover(DIRECTORY, NEON_SLUG), recover(DIRECTORY, NEON_SLUG)], {
        concurrency: "unbounded",
      }),
    );

    expect(session.calls.reloadLocations).toBe(1);
  }),
);
