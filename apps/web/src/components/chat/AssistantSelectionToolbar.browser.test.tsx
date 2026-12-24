import type { AssistantCitation } from "@t3tools/contracts/assistantCitations";
import { EnvironmentId, MessageId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { useState } from "react";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { act, render } from "../../../test/render";
import { AssistantSelectionToolbar } from "./AssistantSelectionToolbar";
import type { AskInSideChatHandler } from "./SideChatCitationPopover";
import "~/index.css";
import type { SelectedTextThreadActionHandler } from "~/selectedTextThreadAction";

const threadRef = {
  environmentId: EnvironmentId.make("message-environment"),
  threadId: ThreadId.make("message-thread"),
};

it("cites assistant text and offers the destination for the current chat", async () => {
  const askSide = vi.fn<AskInSideChatHandler>(() => true);
  const onCite = vi.fn<(citation: AssistantCitation) => boolean>(() => true);
  const onAskAboutSelection = vi.fn<SelectedTextThreadActionHandler>().mockResolvedValue(undefined);
  /** Supplies the message identity that the actual timeline puts on rendered replies. */
  function MessagePreview({ sideChat = false }: { sideChat?: boolean }) {
    const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
    return (
      <div ref={setViewport} style={{ width: 600 }}>
        <p
          data-assistant-citation-source="assistant-message"
          data-assistant-citation-environment={threadRef.environmentId}
          data-assistant-citation-thread={threadRef.threadId}
        >
          Use a native table.
        </p>
        <AssistantSelectionToolbar
          isWorking={false}
          viewport={viewport}
          threadRef={threadRef}
          onCite={onCite}
          {...(sideChat ? {} : { onAskInSideChat: askSide })}
          selectionThreadActions={{
            ask: onAskAboutSelection,
            chatAction: sideChat ? "ask-in-parent" : null,
          }}
        />
      </div>
    );
  }
  await using screen = await render(<MessagePreview />);
  /** Begin a fresh selection gesture after the previous toolbar was dismissed. */
  const selectMessage = async () => {
    await userEvent.click(screen.getByText("Use a native table."));
    await act(async () => {
      const range = document.createRange();
      range.selectNodeContents(screen.container.querySelector("p")!);
      window.getSelection()!.removeAllRanges();
      window.getSelection()!.addRange(range);
    });
  };
  await selectMessage();
  const cite = page.getByRole("button", { name: "Cite selection in composer" });
  await expect.element(cite).toBeVisible();
  await userEvent.click(cite);
  expect(onCite.mock.calls[0]?.[0]).toMatchObject({
    version: 1,
    text: "Use a native table.",
    ...threadRef,
    messageId: MessageId.make("assistant-message"),
  });

  await selectMessage();
  await userEvent.click(page.getByRole("button", { name: "Ask in side chat" }));
  expect(askSide).not.toHaveBeenCalled();
  const comment = page.getByRole("textbox", { name: "Comment on selected text" });
  await expect.element(comment).toHaveFocus();
  await userEvent.fill(comment, "Why is this preferable?");
  // Another side chat can still be starting; the comment must survive the refusal.
  askSide.mockReturnValueOnce(false);
  await userEvent.click(page.getByRole("button", { name: "Save", exact: false }));
  await expect.element(comment).toHaveValue("Why is this preferable?");
  await userEvent.click(page.getByRole("button", { name: "Save", exact: false }));
  const commentedCitation = { ...onCite.mock.calls[0]![0], comment: "Why is this preferable?" };
  expect(askSide).toHaveBeenLastCalledWith(commentedCitation, "draft");
  await expect.element(comment).not.toBeInTheDocument();

  await selectMessage();
  await userEvent.click(page.getByRole("button", { name: "Ask in side chat" }));
  await userEvent.fill(comment, "Why is this preferable?");
  await userEvent.click(page.getByRole("button", { name: "Send", exact: false }));
  expect(askSide).toHaveBeenLastCalledWith(commentedCitation, "send");

  await selectMessage();
  await userEvent.click(page.getByRole("button", { name: "Ask in side chat" }));
  await userEvent.click(page.getByRole("button", { name: "Cancel", exact: true }));
  await expect.element(comment).not.toBeInTheDocument();
  expect(askSide).toHaveBeenCalledTimes(3);
  expect(onAskAboutSelection).not.toHaveBeenCalled();

  await screen.rerender(<MessagePreview sideChat />);
  await selectMessage();
  const askInParent = page.getByRole("button", { name: "Ask in parent" });
  await expect.element(askInParent).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Ask in side chat" }))
    .not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Ask in new thread" })).toBeVisible();
  await userEvent.click(askInParent);
  expect(onAskAboutSelection).toHaveBeenLastCalledWith(
    "ask-in-parent",
    onCite.mock.calls[0]![0],
    "Use a native table.",
  );
});
