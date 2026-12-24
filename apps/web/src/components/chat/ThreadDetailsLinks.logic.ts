import { sourceControlClients } from "@t3tools/client-runtime/source-control-clients";
import type { OrchestrationV2ProjectedTurnItem } from "@t3tools/contracts/orchestrationV2";
import {
  extractMarkdownLinkHrefs,
  markdownLinkDestinationScanner,
  visitMarkdownLines,
} from "@t3tools/shared/markdownLinks";

import { resolveMarkdownFileLinkMeta } from "../../markdown-links";

export const THREAD_LINK_KINDS = ["web", "pullRequest", "file"] as const;
export type ThreadLinkKind = (typeof THREAD_LINK_KINDS)[number];

/** One link as one message writes it. */
export interface MessageLink {
  /** The markdown that renders this link, copied from the message. */
  readonly markdownSource: string;
  /** The link destination as written. It identifies the link across messages. */
  readonly href: string;
}

/** The links of one message row of a thread. */
export interface ThreadMessageLinks {
  /** Identifies the row in loaded history and in a full transcript alike. */
  readonly rowKey: string;
  readonly links: ReadonlyArray<MessageLink>;
}

/** One distinct link of a thread. */
export interface ThreadLink extends MessageLink {
  readonly kind: ThreadLinkKind;
  /** How many times the thread's messages write this link. */
  readonly mentionCount: number;
}

interface TextRange {
  readonly start: number;
  readonly end: number;
}

interface LocatedMessageLink extends MessageLink, TextRange {}

interface LocatedMarkdownLinks {
  readonly links: ReadonlyArray<LocatedMessageLink>;
  /** Every `[label](destination)` range, images included, where no plain-text URL is read. */
  readonly markdownRanges: ReadonlyArray<TextRange>;
}

const BARE_URL_PATTERN = /https?:\/\/[^\s<>"`]+/g;
const INLINE_CODE_PATTERN = /`+[^`\n]+`+/g;
const TRAILING_PUNCTUATION_PATTERN = /[.,;:!?'*_~\]]+$/;

/**
 * Finds the `[` that opens the label closed at `labelEndOffset`.
 *
 * @param messageText - The message markdown.
 * @param labelEndOffset - Offset of the `]` that closes the label.
 * @returns The offset of the opening `[`, or null when the paragraph has none.
 */
function findLabelStartOffset(messageText: string, labelEndOffset: number): number | null {
  let nestedLabelDepth = 0;
  for (let offset = labelEndOffset - 1; offset >= 0; offset -= 1) {
    const character = messageText[offset];
    if (messageText[offset - 1] === "\\") continue;
    if (character === "\n" && messageText[offset - 1] === "\n") return null;
    if (character === "]") nestedLabelDepth += 1;
    if (character !== "[") continue;
    if (nestedLabelDepth === 0) return offset;
    nestedLabelDepth -= 1;
  }
  return null;
}

/**
 * Locates the `[label](destination)` links of a message.
 *
 * The shared parser decides which destinations are links, so code blocks and code spans are
 * left out the same way the chat leaves them out. This function only adds where each link is.
 * Images are not links to list, but their ranges are returned so their URLs are not read twice.
 */
function locateMarkdownLinks(messageText: string): LocatedMarkdownLinks {
  const expectedHrefs = extractMarkdownLinkHrefs(messageText);
  const links: LocatedMessageLink[] = [];
  const markdownRanges: TextRange[] = [];
  if (expectedHrefs.length === 0) return { links, markdownRanges };
  const scanDestination = markdownLinkDestinationScanner(messageText);
  let expectedHrefIndex = 0;
  let searchOffset = 0;
  while (expectedHrefIndex < expectedHrefs.length) {
    const labelEndOffset = messageText.indexOf("](", searchOffset);
    if (labelEndOffset === -1) break;
    searchOffset = labelEndOffset + 2;
    const destination = scanDestination(labelEndOffset + 1);
    if (destination === null) continue;
    const href = messageText.slice(destination.hrefStart, destination.hrefEnd);
    if (href !== expectedHrefs[expectedHrefIndex]) continue;
    expectedHrefIndex += 1;
    const labelStartOffset = findLabelStartOffset(messageText, labelEndOffset);
    markdownRanges.push({ start: labelStartOffset ?? labelEndOffset, end: destination.end });
    if (labelStartOffset === null || messageText[labelStartOffset - 1] === "!") continue;
    links.push({
      start: labelStartOffset,
      end: destination.end,
      href,
      markdownSource: messageText.slice(labelStartOffset, destination.end),
    });
  }
  return { links, markdownRanges };
}

/** Finds the ranges of fenced, indented, and inline code in a message. */
function locateCodeRanges(messageText: string): TextRange[] {
  const codeRanges: TextRange[] = [];
  visitMarkdownLines(messageText, (line, lineStartOffset, isCodeLine) => {
    if (isCodeLine) {
      codeRanges.push({ start: lineStartOffset, end: lineStartOffset + line.length });
      return;
    }
    for (const codeSpan of line.matchAll(INLINE_CODE_PATTERN)) {
      const start = lineStartOffset + codeSpan.index;
      codeRanges.push({ start, end: start + codeSpan[0].length });
    }
  });
  return codeRanges;
}

/** Replaces the given ranges with spaces, so every other offset stays where it was. */
function blankRanges(messageText: string, ranges: ReadonlyArray<TextRange>): string {
  const sortedRanges = [...ranges].sort((left, right) => left.start - right.start);
  let blankedText = "";
  let copiedOffset = 0;
  for (const range of sortedRanges) {
    if (range.start < copiedOffset) continue;
    blankedText +=
      messageText.slice(copiedOffset, range.start) + " ".repeat(range.end - range.start);
    copiedOffset = range.end;
  }
  return blankedText + messageText.slice(copiedOffset);
}

/**
 * Removes sentence punctuation that follows a URL written in prose.
 *
 * A closing parenthesis stays when the URL opens it, as in `/wiki/Foo_(bar)`.
 */
function trimUrlTrailingPunctuation(url: string): string {
  let trimmedUrl = url.replace(TRAILING_PUNCTUATION_PATTERN, "");
  while (trimmedUrl.endsWith(")")) {
    const openCount = trimmedUrl.split("(").length - 1;
    const closeCount = trimmedUrl.split(")").length - 1;
    if (closeCount <= openCount) break;
    trimmedUrl = trimmedUrl.slice(0, -1).replace(TRAILING_PUNCTUATION_PATTERN, "");
  }
  return trimmedUrl;
}

/** Locates the URLs a message writes as plain text, outside the given ranges. */
function locateBareUrls(
  messageText: string,
  excludedRanges: ReadonlyArray<TextRange>,
): LocatedMessageLink[] {
  if (!messageText.includes("://")) return [];
  const searchableText = blankRanges(messageText, excludedRanges);
  const locatedLinks: LocatedMessageLink[] = [];
  for (const urlMatch of searchableText.matchAll(BARE_URL_PATTERN)) {
    const url = trimUrlTrailingPunctuation(urlMatch[0]);
    locatedLinks.push({
      start: urlMatch.index,
      end: urlMatch.index + url.length,
      href: url,
      // Angle brackets make the whole URL one link, whatever punctuation it holds.
      markdownSource: `<${url}>`,
    });
  }
  return locatedLinks;
}

/**
 * Extracts the links of one message, in the order the message writes them.
 *
 * @param messageText - The message markdown.
 * @returns Markdown links and plain-text URLs. Links inside code are left out.
 */
export function extractMessageLinks(messageText: string): MessageLink[] {
  if (!messageText.includes("](") && !messageText.includes("://")) return [];
  const markdownLinks = locateMarkdownLinks(messageText);
  const bareUrls = locateBareUrls(messageText, [
    ...markdownLinks.markdownRanges,
    ...locateCodeRanges(messageText),
  ]);
  return [...markdownLinks.links, ...bareUrls]
    .sort((left, right) => left.start - right.start)
    .map(({ href, markdownSource }) => ({ href, markdownSource }));
}

type MessageTurnItem = Extract<
  OrchestrationV2ProjectedTurnItem["item"],
  { readonly type: "user_message" | "assistant_message" }
>;

// A settled message keeps its item object while the thread changes, so its links are read once.
const linksByMessageItem = new WeakMap<MessageTurnItem, ReadonlyArray<MessageLink>>();

/**
 * Reads the links of every settled message row.
 *
 * @param rows - Thread rows in timeline order, from loaded history or a full transcript.
 * @returns One entry per message row, also for a message without links. A reply that still
 *   streams is left out until it completes.
 */
export function readThreadMessageLinks(
  rows: ReadonlyArray<OrchestrationV2ProjectedTurnItem>,
): ThreadMessageLinks[] {
  const threadMessageLinks: ThreadMessageLinks[] = [];
  for (const row of rows) {
    const item = row.item;
    if (item.type !== "user_message" && item.type !== "assistant_message") continue;
    if (item.type === "assistant_message" && item.streaming) continue;
    let links = linksByMessageItem.get(item);
    if (links === undefined) {
      links = extractMessageLinks(item.text);
      linksByMessageItem.set(item, links);
    }
    threadMessageLinks.push({ rowKey: `${row.sourceThreadId}:${row.sourceItemId}`, links });
  }
  return threadMessageLinks;
}

/**
 * Tells whether a transcript scan still joins the loaded history without a gap.
 *
 * A scan is a snapshot. When the thread is reopened later, its loaded history can start after
 * the last row the scan saw, and the rows between them would be missing.
 */
export function scanReachesLoadedHistory(
  scannedMessages: ReadonlyArray<ThreadMessageLinks>,
  loadedMessages: ReadonlyArray<ThreadMessageLinks>,
): boolean {
  if (loadedMessages.length === 0) return true;
  const scannedRowKeys = new Set(scannedMessages.map((message) => message.rowKey));
  return loadedMessages.some((message) => scannedRowKeys.has(message.rowKey));
}

/**
 * Joins a transcript scan with the loaded history, in timeline order.
 *
 * The loaded history is newer, so it replaces the scanned rows it also holds.
 */
export function mergeThreadMessageLinks(
  scannedMessages: ReadonlyArray<ThreadMessageLinks>,
  loadedMessages: ReadonlyArray<ThreadMessageLinks>,
): ThreadMessageLinks[] {
  const loadedRowKeys = new Set(loadedMessages.map((message) => message.rowKey));
  const olderMessages = scannedMessages.filter((message) => !loadedRowKeys.has(message.rowKey));
  return [...olderMessages, ...loadedMessages];
}

/**
 * Classifies a link destination the way the chat renders it.
 *
 * @returns The kind, or null for a destination the list does not show: app-internal links
 *   such as quotes and thread links, and anything that is not a web page or a file.
 */
function classifyThreadLink(
  href: string,
  cwd: string | undefined,
  homeDirectory: string | undefined,
): ThreadLinkKind | null {
  if (/^https?:\/\//i.test(href)) {
    return sourceControlClients.parseChangeRequestUrl(href) === null ? "web" : "pullRequest";
  }
  return resolveMarkdownFileLinkMeta(href, cwd, cwd, homeDirectory) === null ? null : "file";
}

/**
 * Builds the list of distinct links of a thread from each message's links, in timeline order.
 * `cwd` and `homeDirectory` resolve relative and `~/` file links.
 * Returns one entry per destination, in the order the thread first writes each one, with the
 * markdown of that first mention.
 */
export function summarizeThreadLinks(
  threadMessageLinks: ReadonlyArray<ThreadMessageLinks>,
  cwd: string | undefined,
  homeDirectory: string | undefined,
): ThreadLink[] {
  // A map keeps its keys in insertion order, which is the order of the first mentions.
  const threadLinkByHref = new Map<string, ThreadLink>();
  for (const message of threadMessageLinks) {
    for (const messageLink of message.links) {
      const firstMention = threadLinkByHref.get(messageLink.href);
      if (firstMention !== undefined) {
        threadLinkByHref.set(messageLink.href, {
          ...firstMention,
          mentionCount: firstMention.mentionCount + 1,
        });
        continue;
      }
      const kind = classifyThreadLink(messageLink.href, cwd, homeDirectory);
      if (kind === null) continue;
      threadLinkByHref.set(messageLink.href, { ...messageLink, kind, mentionCount: 1 });
    }
  }
  return [...threadLinkByHref.values()];
}
