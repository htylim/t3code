import { mSource } from "gt-react";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { RunId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { describe, expect, expectTypeOf, it } from "vite-plus/test";
import { makeThreadFixture } from "../test-fixtures";
import {
  formatSidebarRecency,
  presentThread,
  type SidebarThreadOrder,
  type SidebarRecency,
} from "./Sidebar.presentation";

/** Keep send, reactivation, completion, settlement, and wake clocks deliberately different. */
function conversation(id: string) {
  return makeThreadFixture({
    id: ThreadId.make(id),
    createdAt: "2026-11-06T01:00:00.000Z",
    latestUserMessageAt: "2026-11-06T10:19:00.000Z",
    latestUserAuthoredMessageAt: "2026-11-06T09:00:00.000Z",
    unsettledAt: "2026-11-06T10:10:00.000Z",
    settledAt: "2026-11-06T10:15:00.000Z",
    snoozedUntil: "2026-11-06T10:40:00.000Z",
    latestRun: {
      runId: RunId.make(`run-${id}`),
      status: "completed",
      requestedAt: "2026-11-06T10:00:00.000Z",
      startedAt: "2026-11-06T10:00:00.000Z",
      completedAt: "2026-11-06T10:18:00.000Z",
      assistantMessageId: null,
    },
  });
}

describe("sidebar thread presentation", () => {
  it.each([
    { kind: "inbox", returnedAt: () => undefined, expected: "2m" },
    { kind: "sent", expected: "1h" },
    { kind: "active", expected: "10m" },
    { kind: "pinned", expected: "9h" },
    { kind: "settled", expected: "5m" },
    { kind: "snoozed", expected: "10m" },
  ] satisfies ReadonlyArray<SidebarThreadOrder & { readonly expected: string }>)(
    "$kind displays its ordering clock despite newer user-role messages",
    (scenario) => {
      const presentation = presentThread(conversation("clocks"), scenario);
      expect(
        formatSidebarRecency(presentation.recency, Date.parse("2026-11-06T10:20:00.000Z"), mSource),
      ).toBe(scenario.expected);
      expectTypeOf<EnvironmentThreadShell>().not.toMatchTypeOf<SidebarRecency>();
    },
  );

  it("uses the same observed return snapshot for placement and age without rewriting older records", () => {
    const first = conversation("first");
    const second = conversation("second");
    const firstReturn = Date.parse("2026-11-06T10:19:00.000Z");
    const secondReturn = Date.parse("2026-11-06T10:19:30.000Z");
    const initial = [second, first].map((thread) =>
      presentThread(thread, {
        kind: "inbox",
        returnedAt: (thread) => (thread === first ? firstReturn : undefined),
      }),
    );
    const updated = [second, first].map((thread) =>
      presentThread(thread, {
        kind: "inbox",
        returnedAt: (thread) => (thread === second ? secondReturn : firstReturn),
      }),
    );
    const now = Date.parse("2026-11-06T10:20:00.000Z");
    expect(initial.map((presentation) => presentation.thread.id)).toEqual([second.id, first.id]);
    expect(
      initial.map((presentation) => formatSidebarRecency(presentation.recency, now, mSource)),
    ).toEqual(["2m", "1m"]);
    expect(updated.map((presentation) => presentation.thread.id)).toEqual([second.id, first.id]);
    expect(
      updated.map((presentation) => formatSidebarRecency(presentation.recency, now, mSource)),
    ).toEqual(["now", "1m"]);
    expect(updated[1]).toBe(initial[1]);
    expect(updated[0]).not.toBe(initial[0]);
  });
});
