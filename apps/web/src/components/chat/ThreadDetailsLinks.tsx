import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { threadKey } from "@t3tools/client-runtime/state/entities";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { msg, T, useGT, useMessages } from "gt-react";
import { ChevronDownIcon, LinkIcon } from "lucide-react";
import { useState } from "react";

import { cn } from "../../lib/utils";
import {
  useServerConfigs,
  useThreadHistory,
  useThreadVisibleTurnItems,
} from "../../state/entities";
import { orchestrationEnvironment } from "../../state/orchestration";
import { useAtomCommand } from "../../state/use-atom-command";
import { useThreadLinkScanStore } from "../../threadLinkScanStore";
import ChatMarkdown from "../ChatMarkdown";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "../ui/collapsible";
import { Spinner } from "../ui/spinner";
import { ThreadDetailsControl } from "./ThreadDetailsControl";
import {
  mergeThreadMessageLinks,
  readThreadMessageLinks,
  scanReachesLoadedHistory,
  summarizeThreadLinks,
  THREAD_LINK_KINDS,
  type ThreadLinkKind,
} from "./ThreadDetailsLinks.logic";
import {
  THREAD_DETAILS_PANEL_CHEVRON_CLASS,
  THREAD_DETAILS_PANEL_ICON_CLASS,
  THREAD_DETAILS_PANEL_LOCKED_ROW_CLASS,
} from "./threadDetailsPanelStyles";
import { ThreadDetailsSection } from "./ThreadDetailsSection";

type ThreadLinkKindFilter = ThreadLinkKind | "all";

const KIND_FILTER_LABELS = {
  all: msg({ context: "link filter: every kind of link" })`All`,
  web: msg({ context: "link filter: links to web pages" })`Web`,
  pullRequest: msg({ context: "link filter: links to pull requests" })`PRs`,
  file: msg({ context: "link filter: links to files" })`Files`,
} satisfies Record<ThreadLinkKindFilter, unknown>;

/**
 * Lists every link in the thread's messages, in the order the conversation first writes them.
 * It is one panel row that starts closed and shows the link count, also when the count is zero.
 * Opening it downloads the full transcript once, to read the messages the thread has not loaded.
 * Each link renders through `ChatMarkdown`, so it looks and opens exactly as it does in the chat.
 */
export function ThreadDetailsLinks({
  environmentId,
  threadId,
  cwd,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  /** The folder relative file links resolve against; the chat's own markdown folder. */
  readonly cwd: string | undefined;
}) {
  const gt = useGT();
  const m = useMessages();
  const threadRef = scopeThreadRef(environmentId, threadId);
  const scanKey = threadKey(threadRef);
  const loadedRows = useThreadVisibleTurnItems(threadRef);
  const hasEarlierMessages = useThreadHistory(threadRef).hasMoreHistory;
  const homeDirectory = useServerConfigs().get(environmentId)?.homeDirectory;
  const scan = useThreadLinkScanStore((state) => state.scanByThreadKey[scanKey]);
  const setScan = useThreadLinkScanStore((state) => state.setScan);
  const loadThreadTranscript = useAtomCommand(orchestrationEnvironment.threadTranscript, {
    reportFailure: false,
  });
  const [expanded, setExpanded] = useState(false);
  const [selectedKind, setSelectedKind] = useState<ThreadLinkKindFilter>("all");

  const loadedMessages = readThreadMessageLinks(loadedRows);
  const scannedMessages =
    scan?.status === "scanned" && scanReachesLoadedHistory(scan.messages, loadedMessages)
      ? scan.messages
      : null;
  const coversWholeThread = !hasEarlierMessages || scannedMessages !== null;
  const threadLinks = summarizeThreadLinks(
    scannedMessages === null
      ? loadedMessages
      : mergeThreadMessageLinks(scannedMessages, loadedMessages),
    cwd,
    homeDirectory,
  );

  const scanEarlierMessages = async () => {
    setScan(scanKey, { status: "scanning" });
    const result = await loadThreadTranscript({ environmentId, input: { threadId } });
    setScan(
      scanKey,
      result._tag === "Success"
        ? { status: "scanned", messages: readThreadMessageLinks(result.value.items) }
        : { status: "failed" },
    );
  };

  const presentKinds = THREAD_LINK_KINDS.filter((kind) =>
    threadLinks.some((link) => link.kind === kind),
  );
  const activeKind =
    selectedKind !== "all" && presentKinds.includes(selectedKind) ? selectedKind : "all";
  const shownLinks =
    activeKind === "all" ? threadLinks : threadLinks.filter((link) => link.kind === activeKind);
  // A count from the loaded messages alone is a lower bound until the scan completes.
  const linkCountLabel = `${threadLinks.length}${coversWholeThread ? "" : "+"}`;

  return (
    <ThreadDetailsSection
      headingId="thread-details-links-heading"
      title={gt`Links`}
      showHeading={false}
    >
      <Collapsible
        open={expanded}
        onOpenChange={(open) => {
          setExpanded(open);
          if (open && !coversWholeThread && scan?.status !== "scanning") {
            void scanEarlierMessages();
          }
        }}
      >
        <CollapsibleTrigger render={<ThreadDetailsControl />} className="group/links">
          <LinkIcon aria-hidden className={THREAD_DETAILS_PANEL_ICON_CLASS} />
          <span className="truncate">{gt`Links`}</span>
          <span className="ms-auto flex shrink-0 items-center gap-2">
            <span className="text-xs font-normal text-muted-foreground tabular-nums">
              {linkCountLabel}
            </span>
            <ChevronDownIcon
              aria-hidden
              className={cn(
                THREAD_DETAILS_PANEL_CHEVRON_CLASS,
                "-rotate-90 transition-transform group-aria-expanded/links:rotate-0 motion-reduce:transition-none rtl:group-aria-[expanded=false]/links:rotate-90",
              )}
            />
          </span>
        </CollapsibleTrigger>
        <CollapsiblePanel>
          {presentKinds.length > 1 ? (
            <div
              role="group"
              aria-label={gt`Filter links by kind`}
              className="flex flex-wrap items-center gap-1 px-2.5 pt-1 pb-1.5"
            >
              {(["all", ...presentKinds] as const).map((kind) => (
                <ThreadDetailsControl
                  key={kind}
                  part="meta"
                  tone={kind === activeKind ? "primary" : "default"}
                  aria-pressed={kind === activeKind}
                  onClick={() => setSelectedKind(kind)}
                >
                  {m(KIND_FILTER_LABELS[kind])}
                  <span className="font-normal tabular-nums">
                    {kind === "all"
                      ? threadLinks.length
                      : threadLinks.filter((link) => link.kind === kind).length}
                  </span>
                </ThreadDetailsControl>
              ))}
            </div>
          ) : null}
          <ul
            data-thread-details-link-list
            className="m-0 max-h-[13.5rem] list-none overflow-y-auto p-0"
          >
            {shownLinks.map((link) => (
              <li
                key={link.href}
                className={cn(THREAD_DETAILS_PANEL_LOCKED_ROW_CLASS, "flex items-center")}
              >
                {/* Inline markdown wraps the link in a paragraph, which must do the truncation. */}
                <span className="min-w-0 flex-1 [&_p]:truncate">
                  <ChatMarkdown
                    inline
                    text={link.markdownSource}
                    cwd={cwd}
                    environmentId={environmentId}
                    threadRef={threadRef}
                  />
                </span>
                {link.mentionCount > 1 ? (
                  <span
                    className="shrink-0 text-xs font-normal text-muted-foreground tabular-nums"
                    aria-label={gt`Mentioned ${{ count: link.mentionCount }} times`}
                  >
                    ×{link.mentionCount}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {threadLinks.length === 0 && coversWholeThread ? (
            <p className="m-0 px-2.5 py-1.5 text-xs text-muted-foreground">
              <T>No links in this thread.</T>
            </p>
          ) : null}
          {!coversWholeThread && scan?.status === "scanning" ? (
            <div
              role="status"
              className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-muted-foreground"
            >
              <Spinner size="sm" aria-hidden />
              <T>Reading earlier messages…</T>
            </div>
          ) : null}
          {!coversWholeThread && scan?.status === "failed" ? (
            <div className="flex items-start gap-2 px-2.5 py-1.5 text-xs text-muted-foreground">
              <p className="m-0 min-w-0 flex-1">
                <T>Could not read earlier messages. These links are from the loaded messages.</T>
              </p>
              <ThreadDetailsControl part="meta" onClick={() => void scanEarlierMessages()}>
                <T>Retry</T>
              </ThreadDetailsControl>
            </div>
          ) : null}
        </CollapsiblePanel>
      </Collapsible>
    </ThreadDetailsSection>
  );
}
