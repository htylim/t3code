import { act, render as renderScreen } from "../../test/render";
import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts";
import { type ComponentProps } from "react";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";

const state = vi.hoisted(() => ({
  worktreePath: "/tmp/worktree" as string | null,
  branch: "t3/1234abcd" as string | null,
  showContextMenu: vi.fn(),
  writeTextToClipboard: vi.fn(),
}));

vi.mock(import("../localApi"), async (original) => ({
  ...(await original()),
  readLocalApi: (() => ({ contextMenu: { show: state.showContextMenu }, shell: {} })) as never,
}));
vi.mock(import("../hooks/useCopyToClipboard"), async (original) => ({
  ...(await original()),
  writeTextToClipboard: state.writeTextToClipboard,
}));
vi.mock(import("./BranchToolbarBranchSelector"), async (original) => ({
  ...(await original()),
  BranchToolbarBranchSelector: (() => null) as never,
}));
vi.mock(import("../state/entities"), async (original) => ({
  ...(await original()),
  useQuietThreadShell: ((threadRef: unknown) => {
    if (!threadRef) return null;
    return {
      environmentId: "local",
      projectId: "project",
      worktreePath: state.worktreePath,
      branch: state.branch,
    };
  }) as never,
  useProject: (() => ({ workspaceRoot: "/tmp/project" })) as never,
  useThreadShellsForProjectRefs: () => [],
}));

import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import { __setClientSettingsForTests, persistClientSettingsPatch } from "../hooks/useSettings";
import { BranchToolbar } from "./BranchToolbar";
import { useNamedWorktreeStore } from "../namedWorktreeStore";

/** Own the rendered tree and fixture cleanup for one test. */
async function createTestSurface(forkUseH3WorkspacePicker = true) {
  __setClientSettingsForTests({ ...DEFAULT_CLIENT_SETTINGS, forkUseH3WorkspacePicker });
  state.worktreePath = "/tmp/worktree";
  state.branch = "t3/1234abcd";
  useNamedWorktreeStore.setState({ selections: {} });
  state.showContextMenu.mockReset().mockResolvedValue("copy-path");
  state.writeTextToClipboard.mockReset().mockResolvedValue(true);
  const container = document.createElement("div");
  document.body.append(container);
  const screen = await renderScreen(null, { container });

  function render(props: Partial<ComponentProps<typeof BranchToolbar>>) {
    return act(async () =>
      screen.rerender(
        <BranchToolbar
          layout="panel"
          panelSection="workspace"
          environmentId={EnvironmentId.make("local")}
          threadId={ThreadId.make("thread")}
          projectId={ProjectId.make("project")}
          worktreePath={state.worktreePath}
          isServerThread={false}
          showGitControls
          envMode="local"
          envLocked={false}
          startFromOrigin={false}
          onStartFromOriginChange={vi.fn()}
          onEnvModeChange={vi.fn()}
          {...props}
        />,
      ),
    );
  }
  return {
    screen,
    container,
    render,
    async [Symbol.asyncDispose]() {
      try {
        vi.unstubAllGlobals();
        __setClientSettingsForTests(DEFAULT_CLIENT_SETTINGS);
      } finally {
        await screen[Symbol.asyncDispose]();
      }
    },
  };
}

it.each([true, false])(
  "keeps machine choices usable with a locked workspace and H3 picker %s",
  async (enabled) => {
    await using surface = await createTestSurface(enabled);
    const { container, render } = surface;

    const onEnvironmentChange = vi.fn();
    await render({
      onEnvironmentChange,
      isServerThread: true,
      availableEnvironments: ["local", "remote"].map((id) => ({
        environmentId: EnvironmentId.make(id),
        projectId: ProjectId.make("project"),
        label: id,
        isPrimary: id === "local",
        machine: "server",
      })),
    });
    const trigger = container.querySelector("button")!;
    expect(trigger.textContent).toBe("local");
    expect(container.querySelectorAll("button")).toHaveLength(1);

    // A ctrl-click is a macOS secondary click; it must not open the menu.
    await act(async () => {
      trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, ctrlKey: true }));
    });
    expect(document.querySelector('[role="menu"]')).toBeNull();

    await userEvent.click(trigger);
    const newWorktree = [...document.querySelectorAll('[role="menuitemradio"]')].find((option) =>
      option.textContent?.startsWith("New worktree"),
    );
    expect(newWorktree?.getAttribute("aria-disabled")).toBe("true");
    await expect
      .element(page.getByRole("menuitem", { name: /^Previous worktree/ }))
      .not.toBeInTheDocument();
    await userEvent.click(page.getByRole("menuitemradio", { name: "remote" }));
    expect(onEnvironmentChange).toHaveBeenCalledWith("remote");
  },
);

it("shows a started thread's primary machine as a static label in the composer", async () => {
  await using surface = await createTestSurface();
  const { container, render } = surface;

  await render({
    layout: "composer",
    isServerThread: true,
    showGitControls: false,
    availableEnvironments: ["local", "remote"].map((id) => ({
      environmentId: EnvironmentId.make(id),
      projectId: ProjectId.make("project"),
      label: id,
      isPrimary: id === "local",
      machine: "server",
    })),
  });
  expect(container.textContent).toBe("local");
  expect(container.querySelector("button")).toBeNull();
});

it.each([
  ["local", null, "/tmp/project"],
  ["worktree", null, null],
  ["worktree", "/tmp/worktree", "/tmp/worktree"],
] as const)(
  "copies only an existing workspace path with mode %s and worktree %s",
  async (envMode, worktreePath, copiedPath) => {
    await using surface = await createTestSurface();
    const { container, render } = surface;

    state.worktreePath = worktreePath;
    await render({ envMode });
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    await act(async () => {
      container.querySelector('[aria-label="Run context"]')!.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(copiedPath !== null);
    if (copiedPath === null) {
      expect(state.showContextMenu).not.toHaveBeenCalled();
      expect(state.writeTextToClipboard).not.toHaveBeenCalled();
    } else {
      await vi.waitFor(() =>
        expect(state.writeTextToClipboard).toHaveBeenCalledWith(
          copiedPath,
          expect.objectContaining({ target: "workspace path" }),
        ),
      );
    }
  },
);

it("switches an open panel between the H3 and T3 workspace controls", async () => {
  await using surface = await createTestSurface();
  const { container, render } = surface;
  state.worktreePath = null;
  const onEnvModeChange = vi.fn();
  await render({ worktreePath: null, onEnvModeChange });
  await userEvent.click(container.querySelector("button")!);
  await expect.element(page.getByRole("textbox", { name: "Worktree name" })).toBeVisible();
  await userEvent.keyboard("{Escape}");

  await act(async () => {
    await persistClientSettingsPatch({ forkUseH3WorkspacePicker: false }, async () => {});
  });
  await userEvent.click(container.querySelector("button")!);
  await expect
    .element(page.getByRole("textbox", { name: "Worktree name" }))
    .not.toBeInTheDocument();
  await userEvent.click(page.getByRole("menuitemradio", { name: "New worktree", exact: true }));
  expect(onEnvModeChange).toHaveBeenCalledWith("worktree");
  await act(async () => {
    await persistClientSettingsPatch({ forkUseH3WorkspacePicker: true }, async () => {});
  });
  await userEvent.click(container.querySelector("button")!);
  await expect.element(page.getByRole("textbox", { name: "Worktree name" })).toBeVisible();
});
