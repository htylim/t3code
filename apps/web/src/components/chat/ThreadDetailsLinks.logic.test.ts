import { describe, expect, it } from "vite-plus/test";

import {
  extractMessageLinks,
  mergeThreadMessageLinks,
  scanReachesLoadedHistory,
  summarizeThreadLinks,
  type ThreadMessageLinks,
} from "./ThreadDetailsLinks.logic";

/** Builds the links of one message row from its markdown. */
function messageLinks(rowKey: string, messageText: string): ThreadMessageLinks {
  return { rowKey, links: extractMessageLinks(messageText) };
}

describe("thread details links", () => {
  it.each([
    {
      name: "a markdown link keeps its label",
      messageText: "See [the docs](https://example.com/docs) first.",
      expected: [["https://example.com/docs", "[the docs](https://example.com/docs)"]],
    },
    {
      name: "a plain-text URL loses the sentence punctuation after it",
      messageText: "Opened https://example.com/pull/7. Done (see https://example.com/a_(b)).",
      expected: [
        ["https://example.com/pull/7", "<https://example.com/pull/7>"],
        ["https://example.com/a_(b)", "<https://example.com/a_(b)>"],
      ],
    },
    {
      name: "a URL that is already a markdown link is listed once",
      messageText: "[https://example.com](https://example.com)",
      expected: [["https://example.com", "[https://example.com](https://example.com)"]],
    },
    {
      name: "links inside code and images are left out",
      messageText: [
        "Run `curl https://example.com/inline` or:",
        "```sh",
        "curl https://example.com/fenced [x](https://example.com/fenced-link)",
        "```",
        "![shot](https://example.com/shot.png) and [file](src/app.ts:12)",
      ].join("\n"),
      expected: [["src/app.ts:12", "[file](src/app.ts:12)"]],
    },
  ])("extracts links: $name", ({ messageText, expected }) => {
    expect(
      extractMessageLinks(messageText).map((link) => [link.href, link.markdownSource]),
    ).toEqual(expected);
  });

  it("lists each destination once, in first-mention order, with its kind and mention count", () => {
    const threadLinks = summarizeThreadLinks(
      [
        messageLinks(
          "thread:1",
          "[PR](https://github.com/acme/app/pull/7) and [docs](https://example.com)",
        ),
        messageLinks("thread:2", "[app](src/app.ts) and [quote](t3-citation://v1/a/b/c?text=x)"),
        messageLinks("thread:3", "Merged [#7](https://github.com/acme/app/pull/7)."),
      ],
      "/repo",
      undefined,
    );
    expect(threadLinks.map((link) => [link.kind, link.markdownSource, link.mentionCount])).toEqual([
      ["pullRequest", "[PR](https://github.com/acme/app/pull/7)", 2],
      ["web", "[docs](https://example.com)", 1],
      ["file", "[app](src/app.ts)", 1],
    ]);
  });

  it("joins a transcript scan with loaded history and detects a scan that no longer reaches it", () => {
    const scannedMessages = [
      messageLinks("thread:1", "[old](https://example.com/old)"),
      messageLinks("thread:2", "[stale](https://example.com/stale)"),
    ];
    const loadedMessages = [
      messageLinks("thread:2", "[fresh](https://example.com/fresh)"),
      messageLinks("thread:3", "[new](https://example.com/new)"),
    ];
    expect(
      mergeThreadMessageLinks(scannedMessages, loadedMessages).flatMap((message) =>
        message.links.map((link) => link.href),
      ),
    ).toEqual(["https://example.com/old", "https://example.com/fresh", "https://example.com/new"]);
    expect(scanReachesLoadedHistory(scannedMessages, loadedMessages)).toBe(true);
    expect(scanReachesLoadedHistory(scannedMessages, [loadedMessages[1]!])).toBe(false);
  });
});
