import { createRef, useState } from "react";
import { page, userEvent } from "vite-plus/test/browser";
import { expect, it, vi } from "vite-plus/test";

import "~/index.css";

import { act, fakeTimers, render } from "../../../test/render";
import { TimelineMinimap } from "../chat/TimelineMinimap";
import { Sidebar, SidebarProvider, SidebarTrigger } from "./sidebar";

/** Renders a scrollable chat pane with the real prompt navigator on its left edge. */
function ChatPaneWithPromptNavigator() {
  const [scrollNode, setScrollNode] = useState<HTMLElement | null>(null);
  const [navigatorRef] = useState(() => createRef<never>());
  return (
    <main className="relative h-svh flex-1">
      <div ref={setScrollNode} className="@container-size h-full overflow-auto" />
      {scrollNode ? (
        <TimelineMinimap
          ref={navigatorRef}
          hasPersistentGutter
          hitStrip={{ left: 12, width: 24 }}
          items={["first", "second", "third"].map((id, rowIndex) => ({
            id,
            rowIndex,
            userText: id,
            assistantText: null,
          }))}
          stripMap={new Map()}
          scrollNode={scrollNode}
          getVisibleRowRange={() => undefined}
          onSelect={() => {}}
        />
      ) : null}
    </main>
  );
}

it("restores collapsed and expanded desktop state after remounting", async () => {
  await page.viewport(1280, 800);
  const storageKey = "sidebar_persistence_test";
  localStorage.removeItem(storageKey);
  const layout = () => (
    <SidebarProvider storageKey={storageKey}>
      <SidebarTrigger />
    </SidebarProvider>
  );
  {
    await using screen = await render(layout(), { router: false /* no routes involved */ });
    const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });
    await expect.element(trigger).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(trigger);
    await expect.element(trigger).toHaveAttribute("aria-pressed", "false");
  }
  {
    await using screen = await render(layout(), { router: false /* no routes involved */ });
    const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });
    await expect.element(trigger).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(trigger);
  }
  await using screen = await render(layout(), { router: false /* no routes involved */ });
  await expect
    .element(screen.getByRole("button", { name: "Toggle Sidebar" }))
    .toHaveAttribute("aria-pressed", "true");
  localStorage.removeItem(storageKey);
});

it("covers the chat and allows clicks while peeking, then becomes inert when dismissed", async () => {
  await page.viewport(1280, 800);
  const onSelectThread = vi.fn();
  await using screen = await render(
    <SidebarProvider defaultOpen={false}>
      <Sidebar peekOnHover>
        <button type="button" onClick={onSelectThread}>
          Select thread
        </button>
      </Sidebar>
      <SidebarTrigger />
      <ChatPaneWithPromptNavigator />
    </SidebarProvider>,
    { router: false /* exercises sidebar interaction without routing */ },
  );
  using _timers = fakeTimers();
  const sidebar = screen.container.querySelector<HTMLElement>('[data-slot="sidebar"]')!;
  expect(sidebar.inert).toBe(true);

  await act(() => {
    document.dispatchEvent(
      new PointerEvent("pointermove", { pointerType: "mouse", clientX: 2, clientY: 100 }),
    );
    vi.advanceTimersByTime(300);
  });

  expect(sidebar.dataset.peek).toBe("true");
  expect(sidebar.inert).toBe(false);
  // The navigator paints its marks in a layer that ignores the pointer. Making every element
  // hittable lets elementFromPoint report what is painted on top, not only what takes clicks.
  const hittable = document.createElement("style");
  hittable.textContent = "* { pointer-events: auto !important; }";
  screen.container.append(hittable);
  const navigatorMarks = screen.container.querySelectorAll("[data-minimap-strip]");
  expect(navigatorMarks).toHaveLength(3);
  for (const mark of navigatorMarks) {
    const { x, y, width, height } = mark.getBoundingClientRect();
    expect(sidebar.contains(document.elementFromPoint(x + width / 2, y + height / 2))).toBe(true);
  }
  hittable.remove();
  await userEvent.click(screen.getByRole("button", { name: "Select thread" }));
  expect(onSelectThread).toHaveBeenCalledOnce();
  expect(sidebar.dataset.state).toBe("collapsed");

  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(sidebar.inert).toBe(true));
  expect(sidebar.dataset.peek).toBeUndefined();
});
