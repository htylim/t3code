import type { AssistantCitation } from "@t3tools/contracts/assistantCitations";
import { type ReactNode, use, useRef, useState } from "react";
import { HiddenThreadContext } from "./backgroundThread";
import {
  SideChatCitationPopover,
  type AskInSideChatHandler,
  type SideChatCitationAnchor,
} from "./SideChatCitationPopover";

/** A page selection that waits for its comment before a side chat starts. */
interface PendingSideChatCitation {
  readonly citation: AssistantCitation;
  readonly anchor: SideChatCitationAnchor;
}

/**
 * Asks for an optional comment before a side chat starts with text from an HTML preview.
 * `onOpenChange` must keep the preview's row mounted while the comment is open.
 */
export function useHtmlSideChatComment({
  onAskInSideChat,
  getViewport,
  onOpenChange,
}: {
  onAskInSideChat: AskInSideChatHandler | undefined;
  getViewport: () => HTMLElement | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const hidden = use(HiddenThreadContext);
  const [pending, setPending] = useState<PendingSideChatCitation | null>(null);

  /** Opens the comment popup where the selection menu was, or at the top for a full-screen page. */
  const askInSideChat = (citation: AssistantCitation): boolean => {
    const row = rowRef.current;
    if (!row) return false;
    const rowArea = row.getBoundingClientRect();
    const menuArea = row.querySelector("[role=toolbar]")?.getBoundingClientRect() ?? rowArea;
    const top = menuArea.top - rowArea.top;
    const left = menuArea.left - rowArea.left;
    setPending({
      citation,
      anchor: {
        source: row,
        viewport: getViewport() ?? row,
        getBoundingClientRect: () => {
          const current = row.getBoundingClientRect();
          return new DOMRect(current.left + left, current.top + top, 0, 0);
        },
      },
    });
    return true;
  };

  const sideChatComment: ReactNode = pending ? (
    <SideChatCitationPopover
      citation={pending.citation}
      anchor={pending.anchor}
      hidden={hidden}
      onAskInSideChat={onAskInSideChat}
      onOpenChange={onOpenChange}
      onClose={() => setPending(null)}
    />
  ) : null;
  return { rowRef, askInSideChat, sideChatComment };
}
