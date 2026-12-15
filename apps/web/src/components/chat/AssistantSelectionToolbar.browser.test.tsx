import { EnvironmentId, MessageId, ThreadId } from "@t3tools/contracts";
import { useState } from "react";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { act, render } from "../../../test/render";
import { AssistantSelectionToolbar } from "./AssistantSelectionToolbar";
import type { HtmlCitationContext } from "./HtmlCitationActions";
import "~/index.css";
import type { SelectedTextThreadActionHandler } from "~/selectedTextThreadAction";

const threadRef = {
  environmentId: EnvironmentId.make("message-environment"),
  threadId: ThreadId.make("message-thread"),
};

it("cites assistant text and offers the destination for the current chat", async () => {
  const askSide = vi.fn(() => true);
  const onCite = vi.fn<HtmlCitationContext["onCite"]>(() => true);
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
  expect(onAskAboutSelection).not.toHaveBeenCalled();
  expect(askSide).toHaveBeenCalledWith(onCite.mock.calls[0]![0]);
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
