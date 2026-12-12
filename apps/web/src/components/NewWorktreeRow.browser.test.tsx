import { act, render as renderScreen } from "../../test/render";
import "../index.css";
import { useState } from "react";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import type { NamedWorktreeSelection } from "../namedWorktreeStore";
import { NewWorktreeRow } from "./NewWorktreeRow";
import { Menu, MenuPopup, MenuRadioGroup, MenuTrigger } from "./ui/menu";
/** Owns the picker, callbacks, and cleanup for one test. */
async function createTestSurface() {
  const onSelect = vi.fn();
  const onSelectionChange = vi.fn();
  /** Exercise real menu focus and closing behavior around the editable controls. */
  function Picker({ nameRequired = false }: { nameRequired?: boolean }) {
    const [open, setOpen] = useState(false);
    const [selection, setSelection] = useState<NamedWorktreeSelection | null>(null);
    const [workspaceMode, setWorkspaceMode] = useState("local");

    /** Persist composer edits without closing the picker or creating a checkout. */
    function changeSelection(nextSelection: NamedWorktreeSelection | null) {
      onSelectionChange(nextSelection);
      setSelection(nextSelection);
      setWorkspaceMode("worktree");
    }
    return (
      <Menu open={open} onOpenChange={setOpen}>
        <MenuTrigger>Workspace</MenuTrigger>
        <MenuPopup>
          <MenuRadioGroup value={workspaceMode}>
            <NewWorktreeRow
              selection={selection}
              active={workspaceMode === "worktree"}
              disabled={false}
              nameRequired={nameRequired}
              {...(nameRequired ? {} : { onSelectionChange: changeSelection })}
              onSelect={(selection) => {
                onSelect(selection);
                setOpen(false);
              }}
            />
          </MenuRadioGroup>
        </MenuPopup>
      </Menu>
    );
  }

  await using cleanup = new AsyncDisposableStack();
  const screen = cleanup.use(await renderScreen(<Picker />));
  await userEvent.click(screen.getByRole("button", { name: "Workspace" }));
  return {
    screen,
    onSelect,
    onSelectionChange,
    /** Renders required-name creation without preserving the old element. */
    renderRequiredName: () => screen.rerender(<Picker nameRequired />),
    cleanup: cleanup.move(),
    async [Symbol.asyncDispose]() {
      await this.cleanup.disposeAsync();
    },
  };
}

/** Change the native input so React and Base UI both process the edit. */
async function typeName(name: string) {
  const input = document.querySelector<HTMLInputElement>('[aria-label="Worktree name"]')!;
  await act(async () => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, name);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Select the creation action independently of its adjacent editor. */
async function selectRow() {
  await act(async () => document.querySelector<HTMLElement>('[role="menuitemradio"]')!.click());
}

it("starts empty and selects ordinary creation", async () => {
  await using surface = await createTestSurface();

  expect(document.querySelector<HTMLInputElement>('[aria-label="Worktree name"]')!.value).toBe("");
  await selectRow();
  expect(surface.onSelect).toHaveBeenCalledWith(null);
});

it("keeps workspace editing open until the creation row is selected", async () => {
  await using surface = await createTestSurface();

  await typeName("  billing-fix  ");
  expect(surface.onSelect).not.toHaveBeenCalled();
  expect(surface.onSelectionChange).toHaveBeenLastCalledWith({
    name: "billing-fix",
  });
  await selectRow();
  expect(surface.onSelect).toHaveBeenCalledWith({ name: "billing-fix" });
});

it("requires a name during workspace editing while leaving the name input usable", async () => {
  await using surface = await createTestSurface();

  await act(async () => surface.renderRequiredName());
  const row = document.querySelector<HTMLElement>('[role="menuitemradio"]')!;
  const input = document.querySelector<HTMLInputElement>('[aria-label="Worktree name"]')!;
  expect(input.disabled).toBe(false);
  expect(input.placeholder).toBe("Name (required)");
  await userEvent.click(row);
  await act(async () =>
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })),
  );
  expect(surface.onSelect).not.toHaveBeenCalled();
  await userEvent.fill(page.getByLabelText("Worktree name"), "billing-fix");
  await selectRow();
  expect(surface.onSelect).toHaveBeenCalledWith({ name: "billing-fix" });
});

it("blocks creation again when a required name is cleared", async () => {
  await using surface = await createTestSurface();

  await act(async () => surface.renderRequiredName());
  await typeName("billing-fix");
  await typeName(" ");
  await userEvent.click(page.getByRole("menuitemradio"));
  expect(surface.onSelect).not.toHaveBeenCalled();
  expect(document.querySelector('[aria-label="Worktree name"]')).not.toBeNull();
});

it("rejects traversal without closing or selecting the row", async () => {
  await using surface = await createTestSurface();

  await typeName("../outside");
  await selectRow();
  expect(surface.onSelect).not.toHaveBeenCalled();
  expect(document.querySelector('[aria-label="Worktree name"]')).not.toBeNull();
});

it("keeps the edited draft selection when Escape dismisses the picker", async () => {
  await using surface = await createTestSurface();

  await typeName("billing-fix");
  const input = document.querySelector<HTMLInputElement>('[aria-label="Worktree name"]')!;
  await act(async () =>
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })),
  );
  expect(surface.onSelect).not.toHaveBeenCalled();
  expect(surface.onSelectionChange).toHaveBeenLastCalledWith({
    name: "billing-fix",
  });
  expect(document.querySelector('[role="menu"]')?.hasAttribute("data-ending-style") ?? true).toBe(
    true,
  );
});

it("selects New worktree when the name input is focused and keeps it after clicking away", async () => {
  await using surface = await createTestSurface();

  await userEvent.click(page.getByLabelText("Worktree name"));
  expect(page.getByRole("menuitemradio").element().getAttribute("aria-checked")).toBe("true");
  expect(surface.onSelectionChange).toHaveBeenLastCalledWith(null);
  await userEvent.click(document.body);
  await userEvent.click(page.getByRole("button", { name: "Workspace", exact: true }));
  expect(page.getByRole("menuitemradio").element().getAttribute("aria-checked")).toBe("true");
  expect(document.querySelector<HTMLInputElement>('[aria-label="Worktree name"]')!.value).toBe("");
  expect(surface.onSelect).not.toHaveBeenCalled();
});

it("saves an edited name when clicking away without selecting the row", async () => {
  await using surface = await createTestSurface();

  await typeName("billing-fix");
  await userEvent.click(document.body);
  await userEvent.click(page.getByRole("button", { name: "Workspace", exact: true }));
  expect(page.getByRole("menuitemradio").element().getAttribute("aria-checked")).toBe("true");
  expect(document.querySelector<HTMLInputElement>('[aria-label="Worktree name"]')!.value).toBe(
    "billing-fix",
  );
  expect(surface.onSelect).not.toHaveBeenCalled();
});

it("lets an invalid name be corrected before selecting the full creation row", async () => {
  await using surface = await createTestSurface();

  await typeName("../outside");
  await typeName("billing-fix");
  const row = document.querySelector<HTMLElement>('[role="menuitemradio"]')!;
  expect(row.contains(document.querySelector('[aria-label="Worktree name"]'))).toBe(true);
  await selectRow();
  expect(surface.onSelect).toHaveBeenCalledWith({ name: "billing-fix" });
});
