import { page, userEvent } from "vite-plus/test/browser";
import { expect, it, vi } from "vite-plus/test";

import "~/index.css";

import { act, fakeTimers, render } from "../../../test/render";
import { Sidebar, SidebarProvider, SidebarTrigger } from "./sidebar";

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

it("allows clicks while peeking and becomes inert again when dismissed", async () => {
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
  await userEvent.click(screen.getByRole("button", { name: "Select thread" }));
  expect(onSelectThread).toHaveBeenCalledOnce();
  expect(sidebar.dataset.state).toBe("collapsed");

  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(sidebar.inert).toBe(true));
  expect(sidebar.dataset.peek).toBeUndefined();
});
