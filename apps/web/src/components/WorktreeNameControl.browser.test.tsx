import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts";
import type { ComponentProps } from "react";
import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../test/render";
import { namedWorktreeKey, useNamedWorktreeStore } from "../namedWorktreeStore";
import { WorktreeNameControl } from "./WorktreeNameControl";

import "~/index.css";

const projectRef = {
  environmentId: EnvironmentId.make("local"),
  projectId: ProjectId.make("project"),
};
const threadId = ThreadId.make("thread");

/** Builds the control for a draft that creates a worktree. */
function control(props: Partial<ComponentProps<typeof WorktreeNameControl>> = {}) {
  return (
    <WorktreeNameControl
      projectRef={projectRef}
      threadId={threadId}
      activeWorktreePath={null}
      startsNewWorktree
      {...props}
    />
  );
}

/** Reads the name that the next message sends. */
function savedName() {
  return useNamedWorktreeStore.getState().selections[namedWorktreeKey(projectRef, threadId)]?.name;
}

it("saves only valid worktree names and clears the name after the worktree exists", async () => {
  useNamedWorktreeStore.setState({ selections: {} });
  await using screen = await render(control());

  await userEvent.click(page.getByRole("button", { name: "Worktree name" }));
  const nameInput = page.getByRole("textbox", { name: "Worktree name" });
  await expect.element(nameInput).toHaveFocus();
  await userEvent.keyboard("billing-fix/");
  await expect
    .element(page.getByText("Enter a directory name without path separators."))
    .toBeVisible();
  expect(savedName()).toBe("billing-fix");

  await userEvent.keyboard("{Backspace}{Enter}");
  await expect.element(nameInput).not.toBeInTheDocument();
  await expect
    .element(page.getByRole("button", { name: "Worktree name: billing-fix" }))
    .toBeVisible();

  await screen.rerender(
    control({ activeWorktreePath: "/trees/billing-fix", startsNewWorktree: false }),
  );
  expect(savedName()).toBeUndefined();
  await expect.element(page.getByRole("button")).not.toBeInTheDocument();
});
