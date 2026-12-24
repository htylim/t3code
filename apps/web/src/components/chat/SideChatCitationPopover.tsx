import type { AssistantCitation } from "@t3tools/contracts/assistantCitations";
import { withAssistantCitationComment } from "@t3tools/shared/assistantCitations";
import { useGT } from "gt-react";
import { useEffect, useRef, useState } from "react";
import type { AssistantCitationSourceAnchor } from "~/lib/assistantTextSelection";
import { Popover, PopoverPopup } from "../ui/popover";
import {
  AssistantCitationCommentEditor,
  type AssistantCitationCommentEditorHandle,
} from "./AssistantCitationCommentEditor";
import { observeAssistantCitationCommentSource } from "./AssistantCitationSource";
import { resolveAssistantCitationCommentDismissal } from "./assistantCitationCommentDismissal";
import { composerFloatingLayerProps } from "./composerEventScope";

/** How a side chat receives a citation: unsent in its composer, or sent at once. */
export type SideChatCitationDelivery = "draft" | "send";

/**
 * Starts a side chat with a citation. Returns false when no side chat can start now, so the caller
 * keeps the citation and its comment.
 */
export type AskInSideChatHandler = (
  citation: AssistantCitation,
  delivery: SideChatCitationDelivery,
) => boolean;

/** An area inside a rendered page, whose text this document cannot reach. */
interface PageSelectionAnchor {
  readonly source: HTMLElement;
  readonly viewport: HTMLElement;
  readonly getBoundingClientRect: () => DOMRect;
}

/** Where the cited text is: a range in a message, or an area of a rendered page. */
export type SideChatCitationAnchor = AssistantCitationSourceAnchor | PageSelectionAnchor;

/** Returns the area of the cited text. Uses the final line of a passage in a message. */
function resolveCitedRect(anchor: SideChatCitationAnchor): DOMRect {
  if (!("range" in anchor)) return anchor.getBoundingClientRect();
  const { range, source } = anchor;
  const lines = range.getClientRects();
  const finalLine = lines.item(lines.length - 1) ?? range.getBoundingClientRect();
  // Code and tables scroll sideways, so the final line can end in hidden overflow.
  const bounds = source.getBoundingClientRect();
  const left = Math.min(Math.max(finalLine.left, bounds.left), bounds.right);
  const right = Math.max(Math.min(finalLine.right, bounds.right), left);
  return new DOMRect(left, finalLine.top, right - left, finalLine.height);
}

/**
 * Anchors the popup to the cited text. Base UI hides a popup whose anchor scrolls out of view, and
 * the timeline unmounts distant rows, so the anchor stops at the timeline's edge instead.
 */
function createVisibleCitationAnchor(anchor: SideChatCitationAnchor) {
  let lastVisibleRect = resolveCitedRect(anchor);
  return {
    contextElement: anchor.source,
    getBoundingClientRect: () => {
      if (!anchor.source.isConnected) return lastVisibleRect;
      const citedRect = resolveCitedRect(anchor);
      const timelineBounds = anchor.viewport.getBoundingClientRect();
      const lowestTop = timelineBounds.bottom - citedRect.height;
      const visibleTop = Math.max(timelineBounds.top, Math.min(citedRect.top, lowestTop));
      lastVisibleRect = new DOMRect(citedRect.left, visibleTop, citedRect.width, citedRect.height);
      return lastVisibleRect;
    },
  };
}

/**
 * Asks for an optional comment on selected text before a side chat starts with it. It closes the
 * same way as the comment editor that **Cite** opens: clicking away saves a typed comment.
 */
export function SideChatCitationPopover({
  citation,
  anchor,
  hidden,
  onAskInSideChat,
  onOpenChange,
  onClose,
}: {
  citation: AssistantCitation;
  anchor: SideChatCitationAnchor;
  /** Hides the popup but keeps its comment while its thread is out of sight. */
  hidden: boolean;
  onAskInSideChat: AskInSideChatHandler | undefined;
  /** Reports true while this popup is mounted, then false. */
  onOpenChange?: (open: boolean) => void;
  onClose: () => void;
}) {
  const gt = useGT();
  const commentInputRef = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<AssistantCitationCommentEditorHandle>(null);
  const draftCommentRef = useRef<string | null>(null);
  const [voiceSetupOpen, setVoiceSetupOpen] = useState(false);
  const [popupAnchor] = useState(() => createVisibleCitationAnchor(anchor));

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- highlights the cited DOM text while its comment editor is open
  useEffect(() => {
    if (!("range" in anchor)) return;
    return observeAssistantCitationCommentSource({
      anchor,
      citation,
      // The user may still be typing, so losing the source only ends its highlight.
      onUnavailable: () => {},
    });
  }, [anchor, citation]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the virtualized source row mounted while the comment is open and releases it on unmount
  useEffect(() => {
    onOpenChange?.(true);
    return () => onOpenChange?.(false);
  }, [onOpenChange]);

  /** Starts the side chat and closes the popup, which stays open when no side chat can start. */
  const ask = (comment: string, delivery: SideChatCitationDelivery): boolean => {
    if (!onAskInSideChat?.(withAssistantCitationComment(citation, comment), delivery)) return false;
    onClose();
    return true;
  };

  /** Saves a typed comment when the popup is dismissed. Returns false when it must stay open. */
  const settleDraft = (reason: string): boolean => {
    const dismissal = resolveAssistantCitationCommentDismissal({
      reason,
      draft: draftCommentRef.current,
      savedComment: citation.comment,
    });
    if (dismissal.kind === "keep-open") return false;
    if (dismissal.kind === "commit") return ask(dismissal.comment, "draft");
    onClose();
    return true;
  };

  /** Like `settleDraft`, but first asks about discarding and waits for dictation to finish. */
  const settleDraftOnClose = (reason: string): boolean => {
    if (reason === "escape-key") {
      if (editorRef.current?.confirmDiscard()) return false;
      editorRef.current?.cancelDictation();
      return settleDraft(reason);
    }
    const finishingDictation = editorRef.current?.finish((comment) => {
      draftCommentRef.current = comment;
      settleDraft(reason);
    });
    return !finishingDictation && settleDraft(reason);
  };

  return (
    <Popover
      open={!hidden && !voiceSetupOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && !settleDraftOnClose(eventDetails.reason)) eventDetails.cancel();
      }}
    >
      <PopoverPopup
        // The editor keeps its comment while the voice setup dialog or Settings covers the popup.
        keepMounted
        {...composerFloatingLayerProps}
        aria-label={gt`Edit citation comment`}
        width="md"
        padding="compact"
        side="bottom"
        align="end"
        anchor={popupAnchor}
        initialFocus={() => {
          commentInputRef.current?.focus({ preventScroll: true });
          return false;
        }}
        finalFocus={false}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <AssistantCitationCommentEditor
          citation={citation}
          inputRef={commentInputRef}
          editorRef={editorRef}
          onVoiceSetupOpenChange={setVoiceSetupOpen}
          onDraftChange={(comment) => {
            draftCommentRef.current = comment;
          }}
          onSubmit={(comment) => ask(comment, "draft")}
          onSubmitAndSend={(comment) => ask(comment, "send")}
          onCancel={onClose}
        />
      </PopoverPopup>
    </Popover>
  );
}
