import { assistantCitationSource } from "@t3tools/shared/assistantCitations";
import { ArrowUpLeftIcon, MessageSquarePlusIcon } from "lucide-react";
import { chatMarkdownClipboardPayload } from "@t3tools/shared/markdownClipboard";
import type {
  SelectedTextThreadAction,
  SelectedTextThreadActions,
} from "~/selectedTextThreadAction";
import { useAtomValue } from "@effect/atom-react";
import {
  ASSISTANT_CITATION_MAX_TEXT_LENGTH,
  MessageId,
  type AssistantCitation,
  type ScopedThreadRef,
} from "@t3tools/contracts";
import { useGT } from "gt-react";
import { MessagesSquareIcon, QuoteIcon, Volume2Icon } from "lucide-react";
import {
  type MouseEvent,
  use,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { resolveShortcutCommand, type ShortcutMatchContext } from "~/keybindings";
import {
  captureAssistantTextSelection,
  type AssistantCitationSourceAnchor,
} from "~/lib/assistantTextSelection";
import { isEditableFocused } from "~/lib/editableFocus";
import {
  isSelectionRectVisible,
  observeSelectionActions,
  resolveSelectionToolbarMaxWidth,
  resolveSelectionToolbarPosition,
  type SelectionPoint,
} from "~/lib/selectionActions";
import { useOwnerWindow } from "~/lib/ownerWindow";
import { primaryServerKeybindingsAtom } from "~/state/server";
import { Button } from "../ui/button";
import { usePortalContainer } from "../ui/portal-container";
import { BackgroundThreadContext, HiddenThreadContext } from "./backgroundThread";
import { SideChatCitationPopover, type AskInSideChatHandler } from "./SideChatCitationPopover";

export type AssistantToolbarSelection = {
  citation: AssistantCitation;
  placement: Pick<
    Parameters<typeof resolveSelectionToolbarPosition>[0],
    "bounds" | "selection" | "anchorLeft" | "release"
  >;
  sourceAnchor: AssistantCitationSourceAnchor;
  selectedMarkdown: string;
};
export function AssistantSelectionToolbar({
  selectionThreadActions,
  externalSelection,
  onDismissExternal,
  onClearExternal,
  portalContainer: externalPortal,
  viewport,
  isWorking,
  threadRef,
  onCite,
  getShortcutContext,
  onAskInSideChat,
  onSideChatCommentOpenChange,
  readFromHere,
}: {
  viewport: HTMLElement | null;
  isWorking: boolean;
  threadRef: ScopedThreadRef;
  selectionThreadActions?: SelectedTextThreadActions | undefined;
  externalSelection?: AssistantToolbarSelection | null;
  onDismissExternal?: () => void;
  onClearExternal?: () => void;
  portalContainer?: HTMLElement;
  onCite?: (citation: AssistantCitation, sourceAnchor: AssistantCitationSourceAnchor) => boolean;
  getShortcutContext?: ((target?: EventTarget | null) => ShortcutMatchContext) | undefined;
  /** Starts a side chat that cites the selection, after the user adds an optional comment. */
  onAskInSideChat?: AskInSideChatHandler | undefined;
  /** Reports the side chat comment editor opening and closing. */
  onSideChatCommentOpenChange?: ((open: boolean) => void) | undefined;
  /** Reads a reply aloud from the start of the selection. */
  readFromHere?: {
    readonly canRead: (messageId: MessageId) => boolean;
    readonly read: (messageId: MessageId, node: Node, offset: number) => void;
  };
}) {
  const [nativeToolbar, setSelection] = useState<AssistantToolbarSelection | null>(null);
  const [sideChatSelection, setSideChatSelection] = useState<AssistantToolbarSelection | null>(
    null,
  );
  const selection = externalSelection === undefined ? nativeToolbar : externalSelection;
  const toolbarRef = useRef<HTMLDivElement>(null);
  const citeButtonRef = useRef<HTMLButtonElement>(null);
  const actionsRef = useRef<ReturnType<typeof observeSelectionActions> | null>(null);
  const backgroundThread = use(BackgroundThreadContext);
  const hiddenThread = use(HiddenThreadContext);
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const gt = useGT();
  const view = useOwnerWindow();
  const defaultPortal = usePortalContainer();
  const portalContainer = externalPortal ?? defaultPortal;
  const external = externalSelection !== undefined;
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const toolbar = toolbarRef.current;
    if (!toolbar || event.isComposing || event.defaultPrevented) return;
    const citeButton = citeButtonRef.current;
    if (citeButton && !citeButton.disabled) {
      const context = getShortcutContext?.(event.target) ?? {
        editableFocus: isEditableFocused(event.target),
      };
      if (
        resolveShortcutCommand(event, keybindings, { context }) === "chat.citeSelection" &&
        // Screen readers can select reply text while focus stays in the composer.
        (!context.editableFocus ||
          (viewport !== null && captureAssistantTextSelection(viewport, view.getSelection())))
      ) {
        event.preventDefault();
        event.stopPropagation();
        citeButton.click();
        return;
      }
    }
    if (
      backgroundThread ||
      toolbar.contains(event.target as Node) ||
      event.key !== "Tab" ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const action = toolbar.querySelector<HTMLButtonElement>("button:enabled");
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    action.focus({ preventScroll: true });
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures the toolbar DOM node and places it beside the selection before paint; its size follows the actions shown
  useLayoutEffect(() => {
    const toolbar = toolbarRef.current;
    if (!toolbar || !selection) return;
    const viewport = { width: view.innerWidth, height: view.innerHeight };
    // Set before measuring: a narrow timeline wraps the actions, which changes the height, and
    // an earlier position near the right edge would wrap them sooner.
    toolbar.style.left = "0px";
    toolbar.style.top = "0px";
    toolbar.style.maxWidth = `${resolveSelectionToolbarMaxWidth({ bounds: selection.placement.bounds, viewport })}px`;
    const position = resolveSelectionToolbarPosition({
      ...selection.placement,
      release: onCite ? (selection.placement.release ?? null) : null,
      size: { width: toolbar.offsetWidth, height: toolbar.offsetHeight },
      viewport,
    });
    // A dialog's `will-change: transform` makes fixed children start at the dialog, not the window.
    const origin = toolbar.getBoundingClientRect();
    toolbar.style.left = `${position.x - origin.left}px`;
    toolbar.style.top = `${position.y - origin.top}px`;
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the working row can move the selection without a scroll or selectionchange
  useEffect(() => {
    if (!isWorking && toolbarRef.current) actionsRef.current?.selectionChanged();
  }, [isWorking]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- subscribes to document selectionchange and keydown to track text selections in the viewport
  useEffect(() => {
    if (!viewport || external) return;
    const clear = () => setSelection(null);
    const update = (release: SelectionPoint | null) => {
      const nativeSelection = view.getSelection();
      const captured = captureAssistantTextSelection(viewport, nativeSelection);
      const messageId = captured?.source.dataset.assistantCitationSource;
      if (!captured || !messageId) {
        clear();
        return;
      }
      const rect = captured.range.getBoundingClientRect();
      const viewportRect = viewport.getBoundingClientRect();
      if (!isSelectionRectVisible(rect, [viewportRect])) {
        clear();
        return;
      }
      // A selection can cross blocks with different clipping ancestors.
      const common = captured.range.commonAncestorContainer;
      const walker = view.document.createTreeWalker(common, NodeFilter.SHOW_TEXT);
      let node = common.nodeType === Node.TEXT_NODE ? common : walker.nextNode();
      let visible = false;
      for (; node && !visible; node = walker.nextNode()) {
        if (!captured.range.intersectsNode(node)) continue;
        if (node.parentElement && getComputedStyle(node.parentElement).userSelect === "none")
          continue;
        const fragment = view.document.createRange();
        fragment.selectNodeContents(node);
        if (node === captured.range.startContainer) {
          fragment.setStart(node, captured.range.startOffset);
        }
        if (node === captured.range.endContainer) {
          fragment.setEnd(node, captured.range.endOffset);
        }
        if (!fragment.toString().trim()) continue;
        const lines = Array.from(fragment.getClientRects());
        if (!lines.some((line) => isSelectionRectVisible(line, [viewportRect]))) continue;
        const clips: Pick<DOMRect, "left" | "right" | "top" | "bottom">[] = [viewportRect];
        for (
          let element = node.parentElement;
          element && element !== viewport;
          element = element.parentElement
        ) {
          const style = getComputedStyle(element);
          const clipX = style.overflowX !== "visible";
          const clipY = style.overflowY !== "visible";
          if (!clipX && !clipY) continue;
          const bounds = element.getBoundingClientRect();
          const left = bounds.left + element.clientLeft;
          const top = bounds.top + element.clientTop;
          clips.push({
            left: clipX ? left : -Infinity,
            right: clipX ? left + element.clientWidth : Infinity,
            top: clipY ? top : -Infinity,
            bottom: clipY ? top + element.clientHeight : Infinity,
          });
        }
        visible = lines.some((line) => isSelectionRectVisible(line, clips));
      }
      if (!visible) {
        clear();
        return;
      }
      setSelection({
        selectedMarkdown:
          nativeSelection && captured.selector.text.length <= ASSISTANT_CITATION_MAX_TEXT_LENGTH
            ? chatMarkdownClipboardPayload(nativeSelection)?.text.trim() || captured.selector.text
            : captured.selector.text,
        sourceAnchor: { source: captured.source, range: captured.range, viewport },
        citation: {
          version: 1,
          ...threadRef,
          messageId: MessageId.make(messageId),
          ...captured.selector,
        },
        placement: {
          bounds: viewportRect,
          selection: rect,
          // The message's own edge, so selections without a release point share one column.
          anchorLeft: captured.source.getBoundingClientRect().left,
          release,
        },
      });
    };
    const actions = observeSelectionActions({
      element: viewport,
      getActionElement: () => toolbarRef.current,
      restoreAfterScroll: true,
      immediateMultiClick: true,
      onSelection: update,
      onDismiss: clear,
    });
    actionsRef.current = actions;
    // Cite belongs to whichever visible timeline owns the selection; Tab stays foreground-only.
    if (!hiddenThread) view.document.addEventListener("keydown", handleKeyDown, true);
    view.document.addEventListener("selectionchange", actions.selectionChanged);
    return () => {
      view.document.removeEventListener("keydown", handleKeyDown, true);
      view.document.removeEventListener("selectionchange", actions.selectionChanged);
      actions.dispose();
      actionsRef.current = null;
    };
  }, [external, hiddenThread, threadRef, view, viewport]);

  if (sideChatSelection) {
    return (
      <SideChatCitationPopover
        citation={sideChatSelection.citation}
        sourceAnchor={sideChatSelection.sourceAnchor}
        hidden={hiddenThread}
        onAskInSideChat={onAskInSideChat}
        onOpenChange={onSideChatCommentOpenChange}
        onClose={() => setSideChatSelection(null)}
      />
    );
  }
  if (!selection) return null;
  const tooLong = selection.citation.text.length > ASSISTANT_CITATION_MAX_TEXT_LENGTH;
  const dismiss = () => {
    actionsRef.current?.cancel();
    onDismissExternal?.();
    setSelection(null);
  };
  const cite = (event: MouseEvent<HTMLButtonElement>) => {
    let { sourceAnchor } = selection;
    // Keyboard activation reports detail 0. Keep the editor clear of a tapping finger.
    if (
      event.detail > 0 &&
      !("pointerType" in event.nativeEvent && event.nativeEvent.pointerType === "touch")
    ) {
      const source = sourceAnchor.source.getBoundingClientRect();
      sourceAnchor = {
        ...sourceAnchor,
        clickedAt: { x: event.clientX - source.left, y: event.clientY - source.top },
      };
    }
    if (tooLong || !onCite?.(selection.citation, sourceAnchor)) return false;
    onClearExternal?.();
    view.getSelection()?.removeAllRanges();
    dismiss();
    return true;
  };
  const askInSideChat = () => {
    if (tooLong) return;
    setSideChatSelection(selection);
    onClearExternal?.();
    view.getSelection()?.removeAllRanges();
    dismiss();
  };
  const ask = (action: SelectedTextThreadAction) => {
    if (!selectionThreadActions || tooLong) return;
    void selectionThreadActions.ask(action, selection.citation, selection.selectedMarkdown);
    onClearExternal?.();
    view.getSelection()?.removeAllRanges();
    dismiss();
  };
  const source = assistantCitationSource(selection.citation);
  const readable =
    source.kind === "assistant-message" && readFromHere?.canRead(source.messageId) === true;
  const read = () => {
    if (selection.sourceAnchor.kind === "html" || source.kind !== "assistant-message") return;
    const { range } = selection.sourceAnchor;
    readFromHere?.read(source.messageId, range.startContainer, range.startOffset);
    onClearExternal?.();
    view.getSelection()?.removeAllRanges();
    dismiss();
  };
  if (!onCite && !onAskInSideChat && !selectionThreadActions && !readable) return null;
  return createPortal(
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={gt`Selection actions`}
      className="fixed z-50 flex flex-wrap gap-0.5 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
      onPointerDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          dismiss();
        }
      }}
    >
      {onCite ? (
        <Button
          ref={citeButtonRef}
          type="button"
          size="sm"
          variant="ghost"
          disabled={tooLong}
          data-assistant-cite-action={hiddenThread ? undefined : tooLong ? "disabled" : "enabled"}
          aria-label={tooLong ? gt`Selection is too long to cite` : gt`Cite selection in composer`}
          onClick={cite}
        >
          <QuoteIcon aria-hidden="true" />
          {tooLong
            ? gt`Shorten selection`
            : gt({ context: "verb, button that quotes the selected text" })`Cite`}
        </Button>
      ) : null}
      {selectionThreadActions ? (
        <>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={tooLong}
            onClick={() => ask("ask-in-new-thread")}
          >
            <MessageSquarePlusIcon aria-hidden="true" className="size-3.5" />
            {gt`Ask in new thread`}
          </Button>
          {selectionThreadActions.chatAction === "ask-in-parent" ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={tooLong}
              onClick={() => ask("ask-in-parent")}
            >
              <ArrowUpLeftIcon aria-hidden="true" className="size-3.5" />
              {gt`Ask in parent`}
            </Button>
          ) : null}
        </>
      ) : null}
      {onAskInSideChat ? (
        <Button type="button" size="sm" variant="ghost" disabled={tooLong} onClick={askInSideChat}>
          <MessagesSquareIcon aria-hidden="true" />
          {gt`Ask in side chat`}
        </Button>
      ) : null}
      {readable ? (
        <Button type="button" size="sm" variant="ghost" onClick={read}>
          <Volume2Icon aria-hidden="true" />
          {gt`Read from here`}
        </Button>
      ) : null}
    </div>,
    portalContainer ?? document.body,
  );
}
