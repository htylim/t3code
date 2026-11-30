# Fork journal

This journal is the change history of the fork, in chronological order. The oldest entry is first.

- Add new entries at the bottom of the file. Do not insert an entry between older entries.
- Features come in and go out. A later entry can change, replace, or remove what an earlier entry
  added, and upstream can absorb a fork feature. Thus, one entry alone does not show the current
  state of a feature.
- Read the full file before you change or merge fork code. The current scope of the fork is the
  result of all entries together. Source and tests show what exists today.
- Dated merge checks describe what was tested at that time. They are not instructions to restore
  features.

Add an entry for meaningful changes to product behavior, architecture, branding, builds, operations,
or fork policy. When the fork removes or replaces a feature, add an entry that says what went out and
why. Do not edit older entries to describe later changes. Skip mechanical edits and changes that do
not alter the fork's relationship with upstream.

## Entry template

```markdown
## YYYY-MM-DD - Short title

- Upstream baseline: `<commit>`
- Change: What differs from upstream.
- Reason: Why the fork needs the difference.
- Scope: Main files, surfaces, providers, or contracts affected.
- Verification: How the change was checked.
```

## 2026-08-02 - Fork initialized

- Upstream baseline: `e60821f0e`
- Change: Established `fork` as the downstream integration branch and added fork-specific guidance
  and this journal under `docs/fork`.
- Reason: Make downstream intent and drift easy to audit. `main` is the stable release channel;
  `fork` is the continuous release and integration channel.
- Scope: Repository workflow and documentation only; no runtime behavior changed.
- Verification: Both branches began at the same upstream commit. Current branch policy is in
  [Fork guidelines](fork-guidelines.md#branches-and-remotes).

## 2026-08-02 - Add Fork desktop identity

- Upstream baseline: `e60821f0e`
- Change: Desktop versions ending in `-fork` or `-fork.<identifier>` package as `T3 Code (Fork)`
  with bundle identifier `com.htylim.t3code.fork`. The desktop branding contract and environment
  identification pill expose the `Fork` stage in the UI. Fork artifacts omit the upstream update
  feed.
- Reason: Keep the fork installed beside T3 Code Nightly and make the active app unmistakable.
- Scope: Desktop packaging and runtime identity, shared desktop branding contracts, web branding,
  sidebar environment identification, and fork build guidance. Production state remains shared at
  `~/.t3/userdata`.
- Verification: Passed 70 focused shared, desktop environment, desktop artifact, web branding, and
  sidebar identification tests, plus targeted lint and type checks. Built the unsigned Apple Silicon
  `0.0.31-fork.1` DMG, verified its disk-image checksum, and confirmed its name, version, and bundle
  identifier from the packaged `Info.plist`.

## 2026-08-07 - Add Rename Thread keybinding

- Upstream baseline: `a0a7ff840`
- Change: Added the `thread.rename` command with an `F2` default, command-palette entry, and support
  for starting the existing inline rename flow from either web sidebar.
- Reason: Make thread renaming available without opening the thread context menu.
- Scope: Shared keybinding contracts and defaults, web and desktop shortcut handling, both sidebar
  implementations, command palette, and user documentation. Mobile and provider behavior are
  unchanged.
- Verification: Passed 100 focused contract, server backfill, shortcut, Settings, command-palette,
  and rename-dispatch tests; targeted contract, shared, and web type checks; targeted lint and
  formatting checks. In an isolated web environment, confirmed Settings lists **Thread: Rename**
  with `F2`, used `F2` from both sidebar versions, renamed a real thread, and started the same inline
  flow from the command palette.

## 2026-08-08 - Add Sidebar v2 project switching

- Upstream baseline: `4f5834ba7`
- Change: Added the unbound `project.switch` command to Settings and the command palette. A
  configured shortcut opens a searchable logical-project picker; choosing a project opens its
  new-chat draft and scopes Sidebar v2 to that project. The sidebar dropdown remains a pure filter.
- Reason: Make moving between projects a single keyboard-driven action instead of leaving the
  active chat outside the newly selected sidebar scope.
- Scope: Shared keybinding contracts, web and desktop shortcut handling, Settings command discovery,
  command palette, Sidebar v2's existing in-memory scope state, focused tests, and user
  documentation. Mobile, legacy sidebar behavior, server orchestration, providers, and persistence
  are unchanged.
- Verification: Passed 88 focused contract, shortcut, Settings, command-palette, availability,
  switch-composition, scope-bus, and integration tests; targeted contracts and web type checks;
  targeted lint, formatting, and diff checks. In an isolated web environment with two projects,
  assigned the shortcut in Settings, confirmed picker filtering and Escape, and switched in both
  directions. Each selection opened a fresh draft for the chosen project and updated Sidebar v2's
  scope label; the standalone **All projects** filter still changed only the sidebar scope.

## 2026-08-08 - Make Sidebar v2 new chat follow its project filter

- Upstream baseline: `4f5834ba7`
- Change: Moved Sidebar v2's new-chat action beside the project filter and made it scope-aware.
  **All projects** opens the project picker through `chat.new`; a specific filter creates directly
  in that logical project through `chat.newLocal`.
- Reason: Keep the most common sidebar action beside the control that determines its target and
  make the selected filter truthful.
- Scope: Sidebar v2, focused filter-action tests, and user keybinding documentation. Desktop
  inherits the web behavior; the legacy sidebar and mobile are unchanged.
- Verification: Passed all 1,846 web unit tests, the web type check, targeted lint, formatting, and
  diff checks. In an isolated web environment with two projects, confirmed **All projects** opened
  the project picker, then filtered to one project while viewing the other and confirmed the button
  created a fresh draft directly in the filtered project.

## 2026-08-08 - Make Cmd+W close right-panel tabs

- Upstream baseline: `4f5834ba7`
- Change: Added `rightPanel.close`, defaulted `Cmd/Ctrl+W` to it while the right panel is open, and
  routed it through the existing surface cleanup. On macOS, **Close Window** remains available from
  the File menu and window controls but no longer owns the `Cmd+W` accelerator.
- Reason: Close the active right-panel tab before the panel itself and never leave the desktop app
  running without a visible window because of an accidental `Cmd+W` press.
- Scope: Shared keybinding contracts and defaults, web shortcut context and right-panel handling,
  the macOS desktop application menu, focused tests, and user keybinding documentation. Server
  orchestration, providers, database persistence, and mobile are unchanged.
- Verification: Passed 116 focused contract, server keybinding, web shortcut and Settings, and
  desktop menu and window tests; affected contracts, shared, server, web, and desktop type checks;
  targeted lint, formatting, and diff checks. In the desktop development app, confirmed that
  `Cmd+W` closes right-panel tabs and the panel without closing the window.

## 2026-08-09 - Isolate fork release builds from source branches

- Upstream baseline: `4f5834ba7`
- Change: Fork releases now build from the explicitly selected source commit in a disposable
  detached worktree. The release procedure aligns package, client, and Electron versions, verifies
  the compiled server and client versions independently, and forbids moving `fork` when another
  source branch was requested.
- Reason: Setting only the web and Electron build versions produced an artifact whose
  `0.0.31-fork.4` client connected to a bundled server reporting `0.0.31`. Preparing that release
  also moved the local `fork` branch even though a feature branch was the requested source.
- Scope: Fork desktop release policy and manual build instructions only. Runtime code and the
  upstream release workflow are unchanged.
- Verification: Reviewed the documented version sources against the server, web, packaging, and
  upstream release scripts; checked the Markdown diff and command sequence explicitly.

## 2026-08-13 - Adopt upstream Copy Thread ID

Upstream `9e201941a` replaces the fork Copy Thread ID action in the sidebar and chat header.
The fork-specific implementation was removed.

## 2026-08-15 - Adopt upstream desktop asset staging

- Upstream baseline: `a5e29edee`
- Change: Fork desktop releases now use upstream's generated macOS icon and DMG background staging.
  Removed the obsolete runbook fallback that copied the deleted
  `apps/desktop/resources/icon.icns`. Fork product naming, bundle identity, exact-version checks,
  and omission of the upstream update feed remain unchanged.
- Reason: Upstream removed the checked-in desktop icon outputs in favor of generating them from the
  current brand sources. Keeping the old shim would let a release silently package a stale icon.
- Scope: Desktop packaging integration and the manual fork release runbook. Runtime behavior and
  application data remain unchanged.
- Verification: Passed all 53 focused desktop packaging and fork identity tests, the scripts,
  shared, and desktop type checks, targeted lint and formatting, and `git diff --check`.

## 2026-08-17 - Enable T3 Connect in Fork desktop artifacts

- Upstream baseline: `a5e29edeec`
- Change: Fork desktop packaging now uses `.env.example` as the lowest-precedence source for public
  T3 Connect build configuration. Ordinary upstream-identity builds and unconfigured development
  clones remain cloud-disabled.
- Reason: Disposable fork release worktrees do not contain ignored `.env` files, so previous Fork
  artifacts silently omitted T3 Connect even though the source supports it.
- Scope: Public configuration loading, desktop artifact source-build environment, focused tests,
  and fork release guidance.
- Verification: Focused public-config and desktop artifact tests, plus targeted formatting, lint,
  and type checks.

## 2026-08-28 - Merge upstream attachment, feedback, and packaging changes

- Upstream baseline: `acb599d2dc5b`. Integrated 112 upstream commits.
- Side chats adopted upstream's attachment upload queue. Fork desktop builds remain excluded
  from upstream and preview update feeds. The server entrypoint canonicalizes npm and npx
  symlinks so macOS path aliases do not prevent CLI startup.
- Verification: the historical package test matrix passed 7,326 tests with 10 skipped, plus
  merge-focused desktop packaging tests. Scoped typechecks, web/server builds, frozen installation,
  targeted lint and formatting, and diff checks passed. Isolated browser checks covered main
  and side-chat attachments and side-chat composition.

## 2026-08-28 - Settle and replace the active chat with Cmd+W

- Upstream baseline: `acb599d2dc5b`
- Change: Added `thread.settleAndNew`, defaulted `Cmd/Ctrl+W` to it when neither the terminal nor
  right panel is open, and waits for settlement before opening a fresh draft in the same project.
- Reason: Make closing a finished chat behave like closing a tab without weakening the existing
  terminal and right-panel close shortcuts.
- Scope: Shared keybinding contracts and defaults, web and desktop shortcut handling, focused
  tests, and user documentation. Mobile, providers, and server orchestration are unchanged.
- Verification: Passed 94 focused contract, server-default, and web shortcut tests; affected
  contracts, shared, server, and web type checks; targeted lint and formatting; and `git diff
  --check`. In an isolated web environment, pressed `Cmd+W` on an unsettled thread with both panels
  closed, confirmed the source moved to the Settled shelf, and landed on a fresh same-project draft.

## 2026-08-28 - Add unbound prompt navigation actions

- Upstream baseline: `3283bffbdc01`
- Change: Added keybinding actions for moving to the previous, next, first, or last loaded user
  prompt. The actions have no default shortcuts. Main chats and focused side chats navigate their
  own timelines.
- Reason: Make long conversations keyboard-navigable without choosing shortcuts for the user or
  conflicting with operating-system and editor bindings.
- Scope: Shared keybinding contracts, web and desktop timeline navigation, focused tests, and user
  documentation. Mobile, providers, server orchestration, and stored message contracts are
  unchanged.
- Verification: Passed 68 focused tests, affected package type checks, targeted lint and format
  checks, and an isolated browser pass covering all four actions plus main and side-chat focus
  ownership.

## 2026-08-28 - Follow Chat: New project selection in a filtered sidebar

- Upstream baseline: `eafbc4e216e1`
- Change: When **Chat: New** opens the project picker while Sidebar v2 has a project filter, the
  selected project becomes the new filter after its draft opens. **All projects** remains selected
  when no filter was active.
- Reason: A draft created in another project was immediately hidden by the previous sidebar filter.
- Scope: The existing fork-owned Sidebar v2 filter bus, the web command palette, focused tests, and
  user documentation. Desktop inherits the web behavior. Legacy sidebar, mobile, server,
  contracts, providers, and persistence are unchanged.
- Verification: Passed 30 focused filter, project-switch, and command-palette tests; the web type
  check; targeted lint and formatting; and `git diff --check`. In an isolated web environment with
  two projects, **Chat: New** kept **All projects** selected when it was already active, then moved
  an active `t3code` filter to `t3code-filter-project` after opening that project's draft.

## 2026-08-29 - Keep prompt navigation on the minimap cursor

- Upstream baseline: `acb599d2dc5b`
- Change: The web timeline minimap now handles prompt-navigation keybinding actions through the
  same item selection used by clicks. Previous and next move through prompt indices instead of
  reconstructing the selected prompt from scroll pixels.
- Reason: The pixel lookup omitted the list header offset, so every settled key press selected the
  same prompt again and users had to repeat the shortcut.
- Scope: Web and desktop main timelines and side chats. Mobile, providers, server orchestration,
  contracts, stored messages, and keybinding defaults are unchanged.
- Verification: Passed 88 focused timeline tests, the web type check, targeted lint and formatting,
  and `git diff --check`. In an isolated web client, six-prompt navigation passed consecutive and
  rapid previous/next actions, first/last and boundary actions, manual-scroll re-anchoring, minimap
  clicks, and main-versus-side-chat focus ownership.

## 2026-09-03 - Merge upstream assistant citations, attachments, and desktop changes

- Upstream baseline: `fff33f9e8`. Integrated 276 upstream commits.
- Preserved side chats, transient context, prompt navigation, project filtering, and Fork desktop
  identity and update rules. Selected-text side chats use upstream assistant citations.
  Cmd/Ctrl+W follows terminal and right-panel close behavior before settling the current thread.
- Verification: 699 focused tests and a final 400-test subset passed, along with scoped
  typechecks, targeted lint and formatting, frozen installation, and conflict-marker checks.
  The isolated web/server stack responded successfully before its captured process was stopped.

## 2026-09-04 - Merge upstream browser, usage, terminal, and provider changes

- Upstream baseline: `163d86a78`. Integrated 174 upstream commits.
- Preserved side chats, transient context, prompt navigation, project filtering, and Fork desktop
  identity and update rules. Adopted upstream orchestration replay, runtime-context queries,
  compaction, analytics, Markdown, browser import, usage reporting, and terminal changes.
- Verification: 790 focused tests, scoped server, web, mobile, contracts, and shared typechecks,
  frozen installation, targeted lint and formatting, and conflict-marker checks passed.
  Whitespace findings were limited to three payload lines in upstream's React Native patch.

## 2026-09-05 - Manage worktrees from the workspace picker

- Upstream baseline: `163d86a78`
- Change: Web and desktop share a workspace menu listing local worktrees with busy or dirty status.
  Row menus support inline directory rename, path copy, desktop reveal, and confirmed removal.
  The menu fetches checked-out local refs and detached worktrees, retains selection indicators, and
  stays open after rename. Detached worktrees show `(detached)` and remain detached when selected or
  renamed. Removal warnings report no upstream instead of treating default-branch distance as unpushed commits.
  Rename updates settled and archived thread paths. Running worktrees cannot be removed, and the
  current worktree cannot be renamed or removed.
  The picker retains the previous static label once a thread has messages, an active session, or
  an assigned worktree on a saved thread.
- Reason: Reuse and manage existing worktrees without hunting through branches or leaving the composer.
- Scope: Wide and narrow web composer menus, an additive rename RPC, desktop shell reveal, and
  optional confirmation labels and details, and a worktree-only ref query. Native mobile and provider
  adapters are unchanged.
- Verification: 146 focused toolbar, confirmation, and Git driver tests passed, along with web,
  server, contracts, client-runtime, and desktop type checks. An isolated seeded dev server verified
  listing, dirty and busy labels, running restrictions, nested menus, right-click, copying, rename
  errors and success, settled and archived path updates, and clean and forced removal. Regression
  checks cover no-upstream warning text, a worktree-only query without pagination, restored radio
  selection, and rename leaving the menu open. Detached-worktree coverage passed with 152 focused
  Git driver, toolbar, and contract tests, server/web/contracts type checks, and targeted lint and
  formatting. It covers multiple detached checkouts at one commit, stale paths, current-worktree
  detection, branch-list isolation, and rename/removal cache refresh without attaching a branch.
  An isolated dev browser with copied production data verified both `shiphero-api` worktrees,
  the `(detached)` label, selecting alpha as the current workspace, and returning to the local
  checkout. Read-only Git checks confirmed alpha stayed detached at its original commit.

## 2026-09-06 - Integrate upstream shared project defaults

- Upstream baseline: `223ff4490`
- Change: Merged 293 upstream commits. Replaced the Fork new-chat provider, model, and effort
  controls with upstream's shared project defaults and scoped overrides. Saved provider, model,
  and effort defaults migrate when settings load; explicit values and resets in the new field win.
  Removed the permission-default extension and discarded its saved value, using upstream's
  inherited-permission behavior.
  Saving removes the retired field. New side chats use project model overrides before shared
  defaults.
- Reason: Adopt upstream's defaults behavior while preserving saved model preferences. Project
  overrides now take precedence over shared model defaults.
- Scope: Settings contracts and persistence, web and desktop settings, main and side-chat creation,
  and mobile drafts. Integrated upstream compaction declarations, project browser access,
  environment balancing, pending request handling, composer APIs, and sidebar filter persistence
  while preserving side chats, workspace management, and custom navigation.
- Verification: Focused provider, orchestration, HTTP/WebSocket, settings migration, contracts,
  client-runtime, web, desktop, mobile, and packaging tests passed. Type checks passed for server,
  web, desktop, mobile, contracts, shared, and client-runtime. Web and server bundles built.
  Frozen dependency installation passed supply-chain checks. Targeted lint reported no errors;
  formatting and resolution whitespace checks passed. The unchanged upstream Pierre patch has
  space-before-tab payload lines. After removing the permission extension, 160 focused tests and
  server, web, and mobile type checks passed. In an isolated browser with copied thread data and
  a temporary Git project, verified migration, effort changes, inherited permissions, preserved
  unsent drafts, worktree selection, side-chat creation, project model overrides, and reset to
  shared defaults. Preview screenshot capture failed; browser verification used DOM inspection
  and interactions, with saved settings and thread records checked separately.

## 2026-09-11 - Clear the project filter from the keyboard

- Upstream baseline: `223ff4490f76`
- Change: Added **Project: Show All Projects**, defaulting to Shift+Esc outside terminal and preview
  focus, and a separated **All Projects** action after the Project Switch choices. Both clear only
  the sidebar project filter and retain the current chat or draft. Shortcut recording now accepts
  modified Escape while plain Escape cancels recording.
- Reason: Project Switch provides a quick way to focus on a project; users need an equally direct
  way to return to all projects.
- Scope: Shared keybinding catalog/defaults, web and desktop shortcut handling, command palette,
  Settings, and user guidance. Existing menus and dialogs retain dismissal priority. Mobile,
  providers, and server orchestration are unchanged.
- Verification: Passed 134 focused tests, web/contracts/shared type checks, targeted formatting,
  lint, and diff checks. In an isolated web environment copied from real data, verified configured
  Project Switch navigation, the All Projects picker and command-palette actions, Shift+Esc with
  drafts and existing chats, draft-text preservation, repeated clearing, overlay dismissal priority,
  and modified-Escape shortcut recording with plain-Escape cancellation.

## 2026-09-12 - Use inexpensive models for provider tests

- Upstream baseline: `b1e223e2b0d87124883b1410ab52dd6a1338e40d`
- Change: Fork verification instructions prohibit expensive test models and call for models such
  as Claude Sonnet and Codex Terra, using low effort and short prompts and responses.
- Reason: Integration tests should verify behavior without unnecessary provider costs.
- Scope: Live provider testing across all clients, including main threads, side chats, native forks,
  and MCP children. Test models must be selected explicitly instead of inherited from defaults.
- Verification: Documentation review, targeted formatting, and `git diff --check`.

## 2026-09-12 - Consolidate selected-text actions in the citation toolbar

- Upstream baseline: `163d86a78`
- Change: **Ask in new thread** and **Ask in side chat** now appear beside **Cite** in the floating
  selection toolbar. All three use Cite's single-assistant-message selection rules and 8,000-character
  limit. Removed the selected-text right-click wrapper, menu helpers, separate selection reader,
  and side-chat blockquote fallback. New-thread drafts retain their Markdown quote and source-thread
  reference; side-chat drafts retain their assistant citation. Neither action sends automatically.
- Reason: Offer one discoverable selection menu and reuse upstream's selection lifecycle.
- Scope: Web and desktop main timelines, selected-text prompt tests, and user guidance. Compact
  side-chat timelines, native mobile, provider adapters, wire contracts, and server behavior are unchanged.
- Verification: Passed 128 focused selection, prompt, and timeline tests, the web typecheck, targeted
  lint (existing warnings in ChatView and MessagesTimeline), formatting, and whitespace checks.
  In an isolated browser using a SQLite snapshot of real threads, verified all three actions,
  Markdown and source references in the new main draft, a citation in an unsent side chat, side-chat
  closing, Tab navigation, Escape and scroll dismissal, unhandled right-click, and rejection of
  user-message and cross-message selections. Synthetic 8,000/8,001-character selections verified
  the length boundary. Desktop viewport-edge placement passed; the browser resize tool timed out
  before narrow-viewport verification.

## 2026-09-12 - Adopt upstream ordering and context

- Upstream baseline: `b1e223e2b0d87124883b1410ab52dd6a1338e40d`.
- Upstream now owns active-thread ordering and settled timestamps. Removed the fork sorting
  implementation. Side chats adopted upstream's context, question attachment, dismissal,
  project-default, and stop-shortcut behavior.
- Verification: focused contract, provider, settings, web, mobile, desktop, and packaging tests,
  scoped typechecks, targeted lint, frozen installation, and web/server builds passed. Isolated
  web and Electron checks covered side-chat questions with images, cancellation, ordering,
  settle/reopen, project filtering, settings, and phone/tablet layouts. Native mobile execution
  was unavailable on this host.

## 2026-09-13 - Render Codex visualization references as file links

- Upstream baseline: `b1e223e2b0d87124883b1410ab52dd6a1338e40d`
- Change: Codex's private-use `visualize` markers now resolve their JSON `path` through the existing
  file-link renderer. Completed markers show the filename and copy as ordinary Markdown links;
  malformed markers and examples in code or existing links remain literal.
  Source-view dismissal waits until the editor is initialized.
- Reason: Visualization responses previously exposed raw markers and JSON instead of an accessible
  link to the generated HTML file.
- Scope: Shared Markdown parsing and copy/native adapters, covering web and desktop main/side chats
  and mobile. Existing environment-scoped file opening, preview, and close behavior applies.
  Server asset responses cover local and remote clients. Provider adapters, wire contracts,
  Settings, and shortcuts are unchanged.
- Verification: Passed focused parser, streaming/click, copy, native Markdown, file-preview, and HTTP tests;
  web, mobile, server, and changed-parser typechecks; targeted lint, formatting, and diff checks.
  The full client-runtime package typecheck reports two existing `ClientOrchestrationCommand`
  references in `operations/commands.test.ts`, also present at the fork baseline.
  An isolated dev server with a snapshot of real threads verified the original response in main
  and side chats, copying as a Markdown link, opening HTML inside and outside the workspace,
  source/rendered preview switching (including during initial loading), and closing/reopening the
  file. Native simulators were not run.

## 2026-09-20 - Repair regressions found in live integration testing

- Upstream baseline: `7445aa733ada`.
- Cleanup now resolves built-in provider settings through upstream's instance hydration helper.
  Looking only in explicit `providerInstances` rejected ordinary Codex and Claude side chats
  before deleting either the T3 thread or provider history. Explicit instance settings still win.
- The Tiptap composer handles Escape before ProseMirror's unconditional Escape suppression.
  Open composer suggestions dismiss first; otherwise global shortcuts, including Shift+Escape
  to clear the project filter, receive the event without losing the draft.
- Verification: the three new built-in-provider cleanup regressions failed before the fix and
  passed afterward. The focused cleanup and shortcut suites passed 294 tests. Server and web
  typechecks, targeted lint, and production bundles passed. Isolated live Codex Terra and Claude
  Sonnet checks verified side-chat cleanup, selection reuse, workspace
  management, thread references, and the affected shortcuts. Browser screenshot capture failed;
  native device access was disabled. Desktop installers and live user data were not touched.

## 2026-09-20 - Integrate upstream 0.0.42

- Upstream baseline: `7445aa733ada`, following `b1e223e2b0`. Integrates 336 upstream commits
  on `integration/upstream-2026-09-20`, starting from fork commit `d204ea91f238`.
- Upstream now owns reading-position restoration and compressed asset content types. Removed
  the fork bookmark cache and restoration hook, retaining the mounted thread-switch regression
  against upstream's DOM-aware implementation.
- Preserved side chats, selected-text actions, transient provider-history cleanup, workspace
  management, custom shortcuts, and Fork desktop identity. Claude history and deletion workers
  support the bundled CLI. Side chats remain single-model and accept follow-ups after a turn ends.
  Workspace selection follows upstream's separate-worktree requirement for multiple models.
- Verification: more than 3,000 focused tests, scoped web, desktop, mobile, server, contracts,
  and client-runtime typechecks, targeted lint, and web/server builds passed. Bundled history
  and transient-deletion smoke checks used a disposable provider home. No live turns, browser
  checks, native builds, installers, publication, or live-data changes were performed.

## 2026-09-26 - Reveal the hidden sidebar on hover

- Upstream baseline: `7445aa733ada`.
- Change: Holding the mouse at the left edge reveals the collapsed sidebar as a temporary
  overlay. Leaving closes it after a short grace period; Escape dismisses it. The sidebar toggle
  still pins it open, and hover does not change the main view's width or the saved pinned state.
- Reason: Access thread navigation without giving up horizontal space in the main view.
- Scope: Web and desktop, both sidebar layouts and Settings. Touch drawers, native mobile,
  provider adapters, contracts, and connection handling are unchanged.
- Verification: Passed 17 focused tests, web typecheck, targeted lint with an existing warning,
  formatting, and whitespace checks. An isolated browser verified hover intent, leave delay,
  Escape dismissal, pinning, Settings, both sidebar layouts, and menus extending beyond the panel.
  The main view remained 1,536 pixels wide while the preview opened. Browser resizing timed out,
  so narrow-screen behavior and the native desktop shell were not visually verified.

## 2026-09-27 - Integrate upstream through de251fc297

- Upstream baseline: `de251fc297`, following `7445aa733ada`. Integrates 279 upstream commits
  on `integration/upstream-2026-09-27`, starting from fork commit `e79f64f52a`.
- Preserved side chats, transient provider-history cleanup, selected-text actions, workspace
  management, visualization links, sidebar hover reveal, custom shortcuts, and Fork packaging.
  Workspace names remain visible, creating worktrees show upstream's setup label, and composer
  suggestions retain global Escape handling.
- Verification: 3,196 focused tests passed across 109 files, followed by 86 compaction and
  provider/projector tests. Scoped web, server, desktop, mobile, contracts, shared, and
  client-runtime typechecks, targeted lint, and web/server builds passed. Bundled Claude history
  and transient-deletion smoke checks used a disposable provider home. Browser checks, live
  turns, native builds, installers, publication, and live-data changes were not performed.

## 2026-09-27 - Repair regressions found in live fork verification

- Upstream baseline: `de251fc297`.
- Worktree removal now refreshes the target's Git status after non-force removal fails. The force
  confirmation previously used the closed menu's stale snapshot and could report zero dirty files.
- Shift+Escape ignores closed popups retained in the DOM. Upstream's mounted header menu otherwise
  blocked clearing the project filter even when no menu was open. Open popups still consume Escape.
- Verification: reproduced both failures and verified their fixes in an isolated dev client.
  The historical 335-test subset, web typecheck, and targeted lint passed. Live Codex Terra,
  Claude Sonnet, and OpenCode Terra checks covered transient provider-history deletion.
  Browser checks covered selected-text actions, side-chat reuse and focus, both sidebar layouts,
  project filtering, workspace safeguards, and HTML links. Native device access was disabled
  and browser resizing timed out. Native shells and remote/tunnel connections were not exercised.
  The installed app and live database were not changed.

## 2026-10-04 - Integrate upstream Orchestration V2

- Upstream baseline: `8ed276c246`, following `de251fc297`. Integrates the reviewed 102 commits
  on `integration/upstream-2026-10-04`, starting from fork commit `3d23e894299a`.
- Upstream now owns thread control, native forks, reference picking, and runtime defaults. The
  fork implementations were removed first, including their partially replaced behavior.
- Retained side chats, selected-text actions and quotes, transient hiding and provider-history
  cleanup, Codex visualization links, workspace management, sidebar hover reveal,
  project filtering and switching, custom shortcuts, Fork branding, and T3 Connect defaults.
- Adaptations: side chats use V2 projections, requests, runs, and provider sessions. New-thread
  selection prompts attach upstream context records. Side-chat owner context names upstream's
  `t3_thread_read` tool. Cleanup captures native IDs and provider configuration fingerprints,
  blocks late admission through persisted markers, and awaits native unload before deletion.
  Shared provider runtimes remain available to their other threads.
- Verification: focused retained-feature and V2 launch/fork/delete tests passed. Scoped web,
  server, desktop, contracts, and client-runtime typechecks passed. Targeted lint had no errors;
  existing warnings remain. Web and server bundles passed, including a bundled transient-deletion
  command smoke test that rejected an invalid native ID before provider access. Browser and
  native-client verification were not performed. The live install and original fork checkout
  were not changed.

## 2026-10-04 - Repair regressions found in live V2 verification

- Upstream baseline: `8ed276c246`.
- Codex transient cleanup deletes through the runtime that owns the native writer. A second
  app-server could not delete an active writer after unsubscribe. Cleanup now stops native work
  before V2 deletion schedules detach, preserves shared runtimes, and retains failed jobs for retry.
- Selected-text new-thread actions prefill the exact draft returned by upstream navigation.
  Looking up the project again could select an older draft with a different logical project key.
- Side-chat focus no longer counts as browser-preview focus inside the shared right-panel wrapper.
  Guarded prompt-navigation shortcuts now reach the side timeline without moving the main timeline.
- Verification: 1,049 focused tests and five installed-provider deletion safety tests passed.
  Live Codex Terra and Claude Sonnet checks verified owner context through upstream `t3_thread_read`,
  native history removal, preservation of the owner, and upstream native fork history. Browser
  checks covered selection drafts and reuse, regular side chats and both sidebar indicators,
  hover reveal in both layouts, workspace rename and removal, project filtering and switching,
  F2, Cmd+W, prompt navigation, Mermaid rendering and fallback, and visualization-file preview.
  Web and server typechecks and bundles passed. Targeted lint had no errors. Screenshot and resize
  tools failed, and later browser interactions timed out. Native desktop and mobile UI checks
  were not performed. All provider homes and server state were disposable; live data was untouched.

## 2026-10-04 - Restore scoped thread-reference shortcuts on V2

- Upstream baseline: `8ed276c246`.
- Restored `%` for the composing project's threads and `%%` for all projects in the current
  environment. Bare triggers browse recent user activity. Queries accept spaces and search titles,
  project names, branches, and thread IDs. Escape preserves the text; Enter with no results keeps
  the picker open. Embedded percentages such as `100%` do not open it. Both scopes exclude
  subagent threads while retaining ordinary forks.
- Selection uses upstream's context chips, draft records, and provider projection through
  `t3_thread_read`. The retired fork URI format and MCP implementation remain removed.
- Scope: web and desktop main, draft, and side-chat composers. Existing `@` references remain
  available. Native mobile, provider adapters, contracts, persistence, and server behavior are unchanged.
- Verification: 291 focused picker, trigger, dismissal, context projection, rich-text, and draft
  persistence tests passed. Web typecheck and targeted lint passed, with existing lint warnings.
  The broader draft-store suite has one stale Auto-default assertion that also fails on the
  untouched integration commit. An isolated browser pass verified bare and multiword queries,
  project switching, environment scope, current-thread exclusion, Enter and Tab selection,
  Escape and continued typing, empty-search handling, chip persistence after reload, independent
  side-panel drafts, literal percentages, and existing `@` results. Native-client checks were not performed.
- Subagent exclusion verified on 2026-10-13 with 16 picker tests, web typecheck, and targeted lint.
  An isolated Browser panel pass checked both scopes, searches, and reference selection in existing
  and new-thread composers with copied subagent metadata and an ordinary fork fixture.

## 2026-10-04 - Integrate the latest upstream batch

- Upstream baseline: `efecd3cf8b`, following `8ed276c246`. Integrates 127 upstream commits
  on `integration/upstream-2026-10-04`. The separate desktop-profile import branch is excluded
  because the profile recovery is already complete.
- Mermaid rendering now uses upstream's implementation in full. Its renderer, Markdown integration,
  dependencies, lockfile, and license configuration match upstream exactly.
- Retained fork behavior includes `%` and `%%` references, side chats, transient cleanup,
  selected-text actions, workspace management, project switching, custom shortcuts, visualization
  links, and Fork packaging. Conflict resolutions retain both upstream and fork shortcut tests,
  upstream host selection, and transient-thread filtering in search. The retired branch selector
  remains replaced by the fork workspace menu.
- Verification: 691 focused web, server, contracts, workspace, and background-stop tests passed.
  Web, server, and desktop typechecks and the web production build passed. Targeted lint had
  no errors; warnings remain. Diff checks passed outside unchanged upstream patch files,
  whose blank context lines contain spaces. An isolated browser verified Mermaid in main and side
  chats, light and dark themes, source switching and copying, expanded SVG loading and dismissal,
  invalid-source fallback, multiple diagrams, and reload. Native-client verification was not performed.
  The `fork` branch, live profile, and remote branches were not changed.

## 2026-10-04 - Adopt upstream Mermaid rendering

Upstream `5e35272fda`, integrated through `efecd3cf8b`, replaces the fork Mermaid renderer
completely. The fork component, helper, zoom and pan controls, dependencies, license overrides,
and guide were removed. Mermaid is no longer downstream drift.

## 2026-10-04 - Adopt upstream thread control, forking, and defaults

Upstream `8ed276c246` replaces the fork MCP thread-control toolkit, native thread-forking
implementation, and hardcoded Auto defaults. The fork implementations were removed completely,
including advanced controls and their client actions. Maintain upstream's behavior for these features.

The old conversation-reference URI and composer nodes were also removed. `%` and `%%` were later
restored against upstream's context records, as documented above.

## 2026-10-05 - Exclude individual Claude and Codex accounts from usage

- Reason: Exclude a provider account from Cost and Tokens while keeping its limits and ability to run agents.

- Upstream baseline: `efecd3cf8b`.
- Web and desktop provider settings can exclude a Claude or Codex account's history from Cost
  and Tokens. Limits and provider availability are unchanged. Re-enabling inclusion restores
  retained usage. An included account still contributes a directory shared with an excluded account.
- The preference is `forkUsageDashboardIncluded: false` inside the existing provider instance
  config in `settings.json`. Inclusion is the default and removes the key. No settings schema,
  wire contract, or database migration changes are needed. Upstream builds preserve the config
  field but ignore its behavior.
- Merge-sensitive changes are limited to the provider settings component, usage source selection
  and scan key, the shared client usage refresh dependency, and one shared package export. The
  preference helpers and UI control live in separate fork files. Native mobile has no new control;
  server filtering applies to every client and connection mode.
- Verification: 44 focused service, JSON round-trip, client refresh, and provider form tests passed.
  Server, web, shared, and client-runtime typechecks passed. Targeted lint had no errors and one
  existing unused-variable warning. An isolated browser pass with copied usage data verified
  Claude and Codex exclusion, re-enabling, JSON persistence after reload, and Cost and Tokens
  totals. Native-client verification was not performed. Live settings and provider history
  were unchanged.

## 2026-10-06 - Postpone threads without a timer

- Reason: Park a thread until the user resumes it, without choosing a wake time or marking the work finished.

- Upstream baseline: `efecd3cf8b`.
- The current web and desktop sidebar has a Postponed section with normal thread cards,
  single and bulk Postpone thread and Un-postpone thread actions, and a remembered collapse state.
  Parking menu labels follow the sibling Settle/Un-settle wording, with separate bulk action counts.
  Postponing active cards is available through their menus. Postponed cards retain Settle and Snooze
  actions and have a rightmost return-arrow action to un-postpone,
  using the same icon as Un-settle.
  Postponed cards and grouped rows can be dragged into a composer to insert a thread-link chip.
  These drags leave postponement intact and cannot move or reorder threads within the sidebar.
  Verification passed 225 focused sidebar tests, targeted lint, and the web typecheck. An
  isolated Browser-panel pass verified grouped and individual postponed sources, correct chip
  links, unchanged active-thread dragging, and no sidebar move after a cancelled reference drop.
  No provider turn was sent.
  Successful lifecycle actions clear postponement through the shared thread-action hook, including
  Cmd+W and header menus. Settle remains available after automatic server settlement, and Undo
  restores the original postponement snapshot after Settle, Snooze, or Unpin.
  Opening a thread shows a composer notice. A new user message restores it automatically,
  including sends from side chats. Completion, failure, and attention requests leave it postponed.
- A separate client preference stores environment-scoped thread keys and the last user-message
  timestamp. It persists across restarts in that browser or desktop profile, without syncing to
  other devices. No database migration, wire contract, provider adapter, or server changes.
  The legacy sidebar and native mobile have no new section.
- Merge-sensitive changes are limited to the sidebar's classification, menus, card rendering,
  navigation and drag boundaries; the shared header menu; and narrow composer and layout hooks.
  The web context-menu fallback includes pause and play icons for the parking actions.
  Storage, restoration, menu additions, and the composer notice live in separate fork modules.
- Verification: 419 focused storage, restoration, action, permission, menu, sidebar and keybinding
  tests passed. Web typecheck, formatting and diff checks passed. Targeted lint has no errors;
  existing large UI files report warnings.
  An isolated dev-server Browser panel pass confirmed the menu labels, hover actions, direct
  postpone/un-postpone round trip, matching overlay positions, and Cmd+W moving the thread to Settled and
  opening a draft. The Browser host disconnected before hover-settle, Snooze, and Undo could be
  confirmed. Native-client
  verification was not performed.

## 2026-10-07 - Stop background commands outside recent history

- Upstream baseline: `efecd3cf8b`.
- Stop resolves its target in the orchestrator from current runs and pending background work.
  The shared web, desktop, and mobile command path skips the paginated projection lookup when
  the server advertises support. Older servers retain the existing client lookup.
- Codex records terminal handles from terminal-interaction notifications, including after a
  turn settles. Later command updates retain known handles; notifications cannot revive commands
  that have already ended.
- Reason: A visible running-command banner could outlive the latest 77 history rows, causing Stop
  to return without sending an interrupt. Commands started without a handle could also be marked
  stopped without receiving a native termination request.
- Scope: Optional interrupt target and capability contracts, shared client command dispatch,
  orchestrator target resolution, and the Codex adapter. No database migration or UI changes.
- Verification: Focused client, Codex replay, background-work integration, queue, capability, and
  desktop packaging tests passed. Scoped server, contracts, client-runtime, web, and mobile
  typechecks and targeted lint passed. The late-handle regressions fail without the adapter fix.
  Live user data and the installed desktop app were unchanged.

## 2026-10-07 - Release worktrees after subagents finish

- Upstream baseline: `efecd3cf8b`.
- Web and desktop workspace pickers ignore idle and terminal subagents when determining busy
  status. Unsettled conversations, including user forks, still reserve their assigned worktree.
  Queued and executing turns block rename and removal even on settled or archived threads.
- Reason: Completed Codex review children remained unsettled after their parents were settled.
  The sidebar hides these children, but the workspace picker counted them as busy indefinitely.
- Scope: Workspace row classification and its shell-state adapter. No server, database, wire
  contract, provider adapter, or native mobile changes.
- Verification: All 102 focused toolbar tests, web typecheck, targeted lint, formatting, and
  diff checks passed. Seven false-busy regressions fail with the original predicate.
  The installed app and live database were unchanged. Browser verification was not performed.

## 2026-10-08 - Adopt upstream launch permission checks

Upstream `2f85686d9d`, included in nightly `5e2225671f`, replaces the fork's
`t3_thread_launch` permission patch completely. `McpToolAccess.startsThreads` checks caller
liveness, inherits runtime and interaction modes, and rejects escalation before the launch
handler runs. The fork handler, descriptions, and duplicate tests were retired before integration.

The pre-merge audit found partial overlap in provider usage filtering, terminal-worktree cleanup,
Stop recovery, inline HTML rendering, and right-panel shortcuts. These do not replace account-level
usage exclusion, workspace-picker busy classification, server-side Stop targeting and late Codex
terminal handles, visualization-marker parsing, or side chats. Those fork implementations remain.
Upstream's new panel-menu command remains configurable; the fork's side-chat shortcut keeps Mod+T.

## 2026-10-08 - Integrate the October 8 nightly

- Upstream baseline: `5e2225671f`, release `v0.0.46-nightly.20261008.2819`.
  The integration branch brings in 302 commits since `efecd3cf8b`.
- The pre-merge feature audit retired the launch permission patch and retained the remaining
  downstream behavior. The adoption entry below records full and partial upstream overlap.
- Merge adaptations cover Effect 4 import and service changes, RPC permission maps, the shared
  composer and panel APIs, and provider runtime layers. The workspace menu retains upstream's
  environment picker. Side chats honor the new orchestration permission checks.
- Server-resolved Stop also clears idle-thread PR watches. Reopening a closed panel restores
  existing side chats but skips transient chats whose history cleanup runs on close. The new panel
  menu remains configurable while Mod+T keeps opening a side chat by default.
- Live verification restored the panel workspace's copy-path context menu, which the shared
  workspace popup dropped during integration. Pairing binds the optional-scope predicate as a
  SQLite integer because the incoming boolean parameter prevented fresh browser pairing. The
  incoming usage price-race test now awaits cache persistence before removing its fixture directory.
- Verification: Frozen dependency installation, scoped server, web, desktop, mobile, contracts,
  shared, and client-runtime typechecks, source bundle builds, and targeted lint passed. Focused
  checks across every retained fork feature passed: 1,624 tests in 59 suites. One incoming Git diff
  statistics test still fails identically in an untouched nightly checkout. Three symlink-watcher
  tests failed inside the sandbox and passed outside it.
- Browser verification used a disposable home, stopped-thread snapshot, and two temporary Git
  projects. It covered side-chat creation, focus, owning-thread context, transient native-history
  cleanup, persistent close/reopen and sidebar roles; selected-text citation, new-thread, reuse and
  replacement cancellation; `%` and `%%` references; project filters and scoped new threads;
  rename, postpone and restoration; workspace rename and dirty-removal cancellation; custom
  shortcuts, repeated prompt navigation, and hover reveal in current, legacy and Settings sidebars.
  Account exclusion persisted and changed Cost and Tokens while another included instance retained
  shared history. Upstream inline HTML rendered alongside fork visualization links and wrapped
  tables. A low-effort Codex Terra command remained active after its reply, then Stop terminated
  its recorded PID. Synthetic Codex and OpenCode native-history deletion tests also passed.
  Packaged desktop, native mobile, remote/tunnel connections, and live Claude turns were not run;
  their relevant shared logic, contracts, typechecks and packaging checks were covered.

## 2026-10-08 - Add Forge artwork to the Fork header

- Upstream baseline: `5e2225671f`.
- Change: The shared web and desktop sidebar header displays the selected Forge artwork in
  light and dark themes. It retains normal theme colors for the wordmark and controls. The Fork
  pill uses a translucent theme-colored fill and a thin border instead of an opaque secondary
  background. Artwork, Pill, and None remain the existing visibility choices. The neutral overlay
  also works with custom palettes, which otherwise fall back to the pill.
- Reason: Give the fork the chosen visual identity without replacing upstream stage artwork
  or adding another customization setting.
- Scope: A fork-owned header component and artwork assets, a narrow sidebar header integration,
  and the identification settings hook. Both current and legacy sidebars share the header.
  Native mobile, providers, server contracts, authentication artwork, and update tracks are unchanged.
- Verification: All 31 focused settings, stage-artwork, and composer tests, web typecheck,
  targeted lint, formatting, and diff checks passed. A disposable production web build bundled
  both artwork files. Lossless WebP encoding preserves visible pixels and transparency while
  reducing asset size. An isolated dev-server Browser panel pass with a browser-only Fork branding
  fixture confirmed the pill's light and dark computed styles and artwork switching. Saved
  screenshots were blurred, and the panel disconnected before the settings interaction check.
  The installed app and live data were unchanged.

## 2026-10-08 - Add a selectable H3 wordmark to the Fork sidebar

- Upstream baseline: `5e2225671f`.
- Change: Settings > Fork has a device-local "Use H3 wordmark" toggle, enabled by default.
  Turning it off restores T3 in the sidebar. The width probe follows the same preference,
  settings search finds the toggle, and restoring device defaults enables H3 again.
  The Fork pill shares the wordmark's text baseline. Other stages keep the upstream T3 wordmark
  and centered pill layout.
- Reason: Make H3 branding optional without changing the desktop app's identity.
- Scope: Fork settings, client settings persistence, and the shared sidebar brand. App names,
  icons, onboarding, chat marks, desktop identity, and data paths are unchanged. Native mobile
  accepts the additive client preference but does not expose the desktop wordmark toggle.
- Verification: All 333 focused settings, persistence, search, and packaging tests passed.
  Web typecheck, formatting, and targeted lint passed, with existing lint warnings in the
  settings panels. An isolated dev client with a browser-only Fork branding fixture switched
  between H3 and T3 in both themes, retained T3 after a full reload, found the toggle through
  settings search, and restored H3 through both the row reset and device-default reset.
  The visible header and width probe matched. Saved Browser panel screenshots are blurred,
  so this pass verified DOM state and computed styles rather than screenshot appearance.
  A follow-up alignment pass measured matching wordmark and pill text baselines for H3 and
  T3 in light and dark themes at 14, 16, and 20 px interface sizes. Narrow headers still clip
  the pill's wrapped line.

## 2026-10-10 - Integrate upstream through October 10

- Upstream baseline: `a11f464133`, 207 commits since `5e2225671f`.
- Change: Integrate upstream's provider and usage package moves, HostProcess services,
  thread search, sortable panel tabs, and the remaining incoming changes. Preserve the
  fork's side chats and transient cleanup, postpone, `%` and `%%` references, workspace
  management and busy rules, sidebar hover, custom shortcuts and prompt navigation,
  visualization links, wrapped tables, branding, usage-account exclusion, and Stop fixes.
- Reason: Keep the fork current while retaining behavior upstream does not yet replace.
  Upstream `4daec109cd` now owns the identical SQLite pairing-scope fix. Upstream's usage
  fixture lifetime fix replaces the extra fork persistence wait in the price-race test.
- Scope: Resolve 14 conflicts on an isolated integration branch. Move the transient-history
  deletion error into provider-core so the extracted adapter contract does not depend on
  server code. Adapt cleanup to OpenCode's settings/runtime package and Effect environment
  merging. Keep Mod+T for side chats, incoming thread search and tab dragging, live chat tab
  titles, and legacy fork default-model migration. Usage exclusion filters raw instance
  configuration before upstream's provider schema decoding.
- Verification: Frozen dependency installation, scoped server, web, desktop, mobile,
  contracts, shared, client-runtime, provider-core, and OpenCode typechecks, server and web
  bundle builds, targeted lint, and formatting passed. The focused feature checks passed
  2,162 tests. One Git review-diff rename/statistics test fails identically in a separate,
  untouched `a11f464133` checkout. Three settings symlink-watcher tests passed outside the sandbox.
  Diff checks pass apart from unchanged whitespace in upstream's React Native WebView patch.
  An isolated dev-server Browser panel pass with copied, stopped thread history verified
  pairing, project creation, low-cost Codex Terra turns, incoming thread search and match
  cycling, side-chat context reads, live titles, native transient-history cleanup, postpone
  and restoration through the banner and sidebar, `%` and `%%` references, literal percentages,
  table wrapping, reload, and a 900-pixel viewport without page overflow. Stop terminated a
  background command after its provider turn completed and persisted its interrupted status.
  Codex initially selected the globally configured MCP server for a side-chat read; selecting
  the dev app's injected `t3-code` server returned the owning thread correctly. Installed
  desktop, native mobile, and remote connections were not run. The main checkout, `fork`
  branch, installed app, and live data were unchanged.

## 2026-10-10 - Personal provider for live tests

- Upstream baseline: `a11f464133`.
- Change: Live tests must use the ChatGPT `Personal` provider instance. Other accounts and
  provider fallback are forbidden. Test turns explicitly select Personal and Codex Terra with
  low reasoning effort.
- Reason: Keep test usage on the maintainer's personal subscription.
- Scope: Fork development and verification instructions, including side chats and MCP tests.
- Verification: Confirmed `codex_personal` in the live provider catalog. The isolated dev
  configuration enables only Personal. Instructions passed formatting and diff checks.

## 2026-10-11 - Integrate upstream through ed0f7b908b

- Upstream baseline: `ed0f7b908b`, 95 commits since `a11f464133`.
- Change: Integrate on `integration/upstream-2026-10-11` from fork commit `391ea6f102`.
  Resolve seven conflicted files while preserving thread-tag authorization, replay layers and
  exports, legacy fork default-model migration, usage-account exclusion, side chats, and Fork
  settings search. Adopt upstream's shared attachment-only prompt. Complete a new PR test's
  shortcut context and compare canonical paths in the incoming Pi usage-discovery test on macOS.
- Adoption audit: No retained fork feature is fully replaced. Upstream worktree-launch safety
  and queue handling complement workspace management and completed-subagent busy classification.
  Claude workflow stopping and OpenCode stop recovery do not replace server-resolved Stop
  targeting beyond paginated history or late Codex terminal-handle tracking. Source-control
  settings migration retains the fork's legacy default-model migration. Model-preference sync
  does not replace account-level usage exclusion. Side chats, transient history cleanup,
  selected-text actions, tags, postpone, scoped thread references, sidebar hover, custom
  shortcuts, visualization links, wrapped tables, and Fork identity remain downstream behavior.
- Verification: Frozen dependency installation, 2,144 focused tests in 66 suites, nine scoped
  typechecks, server and web source builds, targeted lint, and formatting passed. Diff checks pass
  outside upstream dependency-patch context whitespace. Three settings symlink-watcher tests
  required a rerun outside the sandbox. Lint retains existing warnings in large UI files.
  An isolated Browser panel pass with 21 copied, stopped threads verified Personal/Terra
  low-effort turns, Stop after provider settlement, colored tags and reload persistence,
  F2 rename, side-chat context reads and selected-text reuse with composer focus, native
  transient-history deletion with parent history preserved, postpone and both restoration
  paths, `%` and `%%` references and literal percentages, Cmd+W and Undo, prompt navigation,
  current and legacy sidebar rendering, account usage exclusion, worktree rename, dirty-removal
  cancellation, visualization-marker links and HTML source/rendered views. A 900-pixel
  viewport had no page overflow. No product regression was found in these exercised flows.
  Six focused Stop regressions passed. Removing only fork terminal-handle tracking during
  test transformation made both late-handle cases fail because no native termination was sent.
  Removing the server-resolved client path restored its paginated-history lookup and failed
  the empty-history regression. These controls did not edit the running app's source.
  The isolated title-generation preference required a separate correction to Personal/Terra;
  it initially retained upstream's Astra default. The dev server and Browser panel remain
  available for inspection. Installed desktop, native mobile, remote clients, and installer
  behavior were not run. Nothing was published, and live data was read only.

## 2026-10-17 - Integrate the reviewed upstream snapshot

- Upstream baseline: `da7c4f234db3`, following `ed0f7b908b2e`. Integrates the 775 reviewed
  upstream commits on `t3/review-upstream-feature-changes`, starting from fork commit
  `11ae5e35f83c`. Shared branches and published artifacts are unchanged.
- Adopted upstream's viewport height limit for fallback context menus. Removed the fork's
  equivalent height calculation. Upstream worktree retention rules complement the fork's
  workspace chooser, reuse, and rename actions, so those controls remain.
- Preserved side chats, selected-text chat actions, transient provider-history deletion,
  thread references and tags, postponed threads, project navigation, custom shortcuts,
  usage exclusions, appearance settings, and Fork desktop identity. Side chats now use the
  extracted upstream panel renderer and close hook. Provider selectors read the upstream
  provider catalog rather than the retired server-config field.
- Adapted fork handlers to React Compiler, retained upstream's smaller sidebar subscriptions,
  and migrated the fork's rendered React tests into upstream's headless-browser projects.
  Canonical temporary roots keep macOS filesystem fixtures consistent with Git and realpath.
- Verification: 203 focused Chromium tests, 89 compiler coverage cases for fork source files,
  1,168 focused web unit tests, and 397 contracts/shared/client/packaging tests passed.
  Focused server checks cover provider startup, transient deletion, tags, authorization,
  workspace rename, retention, and usage. Two existing symlink-target settings watcher tests
  still time out on macOS; their watcher implementation is unchanged by this integration.
  Scoped web, mobile, desktop, server, contracts, shared, and client-runtime typechecks,
  targeted lint, and web/server bundles passed.
- The authorized integrated browser pass used an isolated copy of stopped-thread data.
  Personal with Codex Terra at low effort completed main and side-chat turns. Verified tag
  saving, a scrolling context menu in a 400px viewport, side-chat rendering, temporary-thread
  cleanup, removal of its native provider history, and preservation of the main thread.
  No native device or installer checks were run. Nothing was published.

## 2026-10-17 - Verify all retained fork feature groups

- Upstream baseline: `da7c4f234db3`, integrated in `415aa0dfa4`.
- Extended the audit to every active feature group recorded in this journal. Another 709 focused
  tests passed, including MCP creation and tag inheritance, provider context, late Codex command
  handles, installed-provider deletion safety, desktop identity and menus, public Connect build
  defaults, mobile tag appearance, selection, references, and Undo notices. These supplement the
  earlier 203 Chromium cases, compiler coverage, focused unit tests, typechecks, and builds.
- The isolated browser pass verified tags and custom hex/RGB colors, reload persistence,
  postponed cards and notices, settlement/Undo restoration, restoration on a new message,
  existing-thread side surfaces, both sidebar indicators and parent navigation, transient
  side-chat creation and cleanup, owner-context reads, selected-text new-thread drafts,
  repeated side-chat citation reuse and focus, `%` and `%%` insertion, F2, project switching,
  filter clearing, Cmd+W for panels and settle/new, and first/last prompt navigation.
  Both sidebar layouts passed hover reveal and dismissal.
- A disposable Git repository verified worktree rename, reuse, current-workspace guards, and
  refreshed dirty-file counts before force removal. Cancelling preserved the uncommitted file.
  Account usage inclusion toggled both ways in isolated settings and was restored. Automated
  usage tests cover shared directories and aggregate filtering.
- The real Fork header and settings ran in a browser-only component fixture. H3/T3 switching,
  reset, reload persistence, and light/dark Forge artwork passed. Wrapped tables fit 160, 320,
  and 600 pixel containers. Visualization markers became file links and opened the HTML fixture;
  rendered/source switching passed. The final chat page had no horizontal overflow.
- All live prompts in this extended pass used Personal with Luna at low reasoning effort.
  Background text-generation defaults used the same selection. Updated the current fork
  guidance to require cheap models, such as Luna or Sonnet, while preserving the Personal-account
  restriction. No other account ran a live turn. Credential-free Codex and OpenCode deletion
  fixtures used disposable homes; Claude cleanup and account filtering used automated fixtures.
- Limits: Native device access reports "Agent device access is turned off for this environment."
  Native mobile UI, the installed Electron shell, installers, and remote/tunnel connections were
  not exercised. Mobile appearance and desktop packaging behavior have automated coverage.
  The two unchanged upstream macOS symlink-watcher timeouts recorded above remain unresolved.
  No new product regression was found in the exercised fork behavior. Nothing was published.

## 2026-10-17 - Continue the current workspace in a new local chat

- Upstream baseline: `da7c4f234db3`.
- Change: Added the unbound `chat.newLocalContinueWorkspace` action, labeled
  Chat: New Local (Continue Workspace) in Keybindings and the command palette.
  It opens the current project's draft with the source thread's branch and checkout path.
  Draft sources also carry their workspace mode and start-from-origin choice.
  Without a current thread or draft, project defaults apply. Ordinary New Local is unchanged.
- Reason: Starting another chat in the same worktree should not require selecting it again.
- Scope: Shared command catalog, web and desktop shortcuts, command palette, and draft creation.
  Native mobile has its own command palette and does not expose this configurable action.
  Provider adapters, server creation, and connection transports are unchanged.
- Verification: 233 focused draft, shortcut, Settings, action, and contract tests passed,
  plus the web typecheck and targeted lint. Tests cover new and reusable drafts, local and
  detached checkouts, draft workspace choices, remote environment context, and Cmd+N precedence.
  An isolated dev Browser panel pass verified command-palette launch, assigning Cmd+N in
  Settings, worktree inheritance through Cmd+N, empty-draft reuse, local-checkout continuation,
  and creation from a draft containing an unsent prompt without losing that prompt.
  Ordinary New Local still selected project defaults. No installed desktop app or provider
  turn was used; the live database was only read to seed the isolated stopped-thread snapshot.

## 2026-10-17 - Shared sidebar cards by workspace

- Reason: Show which threads share a physical checkout and let users manage that workspace as a group without merging thread state.

- Upstream baseline: `da7c4f234db3`.
- The current web and desktop sidebar groups threads with the same environment, physical
  project, and workspace inside each section except Settled. Singletons retain their existing
  layout. Workspace changes regroup threads automatically. A shared card has one project and
  workspace header, one branch footer, and individual rows with their own metadata and actions.
  Hover replaces a grouped row's metadata with its actions. Selection keeps the existing gestures.
  Right-clicking a workspace card's shared header or footer replaces the selection with that
  card's current threads and opens the existing bulk actions menu. Other cards and sections
  remain outside the selection; a thread row retains its normal context menu.
  Header hover reveals Snooze and Settle controls for every thread in the card, including
  Postponed cards. Grouped rows retain the same Settle label as individual cards. Header actions
  reuse bulk snooze and settle handling for navigation, Undo, and failures.
  Postponed thread cards, grouped rows, and workspace headers show a leftmost up-arrow
  Un-postpone action. Workspace headers use the individual thread action for each current
  card member so underlying snooze or settlement clears first.
  Active thread cards, grouped thread rows, and workspace headers show a leftmost down-arrow
  Postpone hover action. Workspace headers postpone only their current active members.
  These actions recheck section and permission, preserve unrelated selections, and reuse
  existing postponement and forward navigation. Other sections do not show the new action.
  Right-click menus use the same down and up arrows wherever Postpone and Un-postpone
  already have icons. Bulk menus and native desktop menus retain their existing icon policy.
  Grouping mode adds four pixels between cards to distinguish cards of different heights while
  keeping each card's thread rows joined. Workspace cards and individual cards have no border.
- Settings > Fork > Group threads by workspace controls the behavior and defaults on. The
  preference stays on the device. Turning it off restores separate cards and the saved order.
  Fork settings, navigation, and search are also available in development builds so the
  controls can be tested before packaging. Mobile and the legacy sidebar keep their layouts.
- Grouping is a client presentation change. A small sidebar helper owns workspace identity and
  ordering. Threads remain direct list children with the existing handlers for selection, drag,
  file drops, rename, and actions. No thread, workspace, or server state is merged.
- Verification: 424 focused grouping, sidebar, settings, and contracts tests passed. Targeted
  lint, web/mobile/desktop/contracts typechecks, and the production web build passed. The
  authorized browser pass used an isolated copy of stopped-thread data. Verified workspace
  split/rejoin, toggle persistence across reload, hover metadata replacement, range selection
  across single cards and grouped rows, draft styling and discard, drag reorder, pin/unpin,
  postpone/un-postpone, snooze/wake, and unchanged Settled rows. Working used restored
  browser-only status fixtures with one and two threads, without starting agents. Light and
  dark layouts had no horizontal overflow at the sidebar's minimum width. The real Fork
  settings, navigation, and settings search passed in the ordinary development app, including
  toggling workspace grouping both ways. Focused settings tests, lint, and the web typecheck
  also passed after making these controls available in development.
  Screenshots and a short drag recording were retained outside the repository. No product
  defect was found in these flows. Native desktop and mobile UI were not exercised. The
  isolated dev instance remains available for inspection. The card context menu addition
  passed 48 focused membership, selection, and postponed tests, targeted lint, and the web
  typecheck. The browser pass verified header/footer bulk menus, replacement of an outside
  selection, and unchanged individual thread menus without running bulk actions. Header hover
  actions passed 197 focused tests, targeted lint, and the web typecheck. Browser checks on three
  disposable fixture threads verified group Snooze and Settle in Active and Postponed, visible
  row Settle labels, and an untouched thread in another workspace. Live data and installed builds
  were not changed.
  The header Un-postpone addition passed 23 focused grouping, postponed-menu, and restoration
  tests, targeted lint, and the web typecheck. An isolated Browser-panel pass verified the
  Un-postpone hover icon, restoration of all three epic-12 threads, an unrelated thread staying
  postponed, unchanged chat navigation, and persistence after reload. The narrow sidebar had
  no horizontal overflow. No provider turn was sent.
  The Postpone hover addition passed focused grouping and postponement tests, the Sidebar
  React Compiler check, targeted lint, and the web typecheck. An isolated Browser-panel pass
  verified individual cards, grouped rows, whole-card postponement, the Postpone tooltip,
  restoration, forward navigation, and an untouched thread in another workspace.

## 2026-10-17 - Worktree labels, named directories, and local colors

- Upstream baseline: `da7c4f234db3`, merged from fork `9a1a98c554` after initial implementation.
- Change: The web and desktop Workspace picker accepts an optional directory name and color
  on the existing New worktree row. Color selection works with an empty name and follows
  automatic directory naming. In a new-thread draft, focusing the name or opening the color picker
  selects New worktree. Valid edits save without closing the picker and remain after dismissal.
  Existing-thread workspace edits still require explicit selection before creating a checkout.
  Opening focuses the selected workspace row, or the name editor when named creation is active.
  Existing worktrees stay in directory order when selected. The New worktree selection
  covers its full row while name and color editing keep the menu open.
  The details panel shows every assigned worktree as a colored soft pill below the branch,
  with a worktree icon beside the pill and in the top workspace row. Web and desktop
  breadcrumbs show project / worktree pill / thread, and sidebar project labels use the
  same pill. Settled and compact rows prefix their thread title with the worktree pill.
  Sidebar card and search-result tooltips show the worktree pill on its own row below the branch.
  Pills show the containing worktree directory name. For a multi-repository task, this is the shared
  root rather than an individual repository checkout. Automatic paths follow upstream allocation
  and remain stable when generated branch names change.
  Unsaved colors default to gray, which is also available in both color pickers.
  Static worktree branch naming defaults to an empty prefix across clients. Explicitly
  saved prefixes remain unchanged; resetting the prefix selects no prefix.
  Main checkouts and drafts awaiting a worktree have no pill in these locations.
  Clicking a pill opens Rename worktree. Every pill has Rename worktree and Change worktree in its
  own context menu; Change worktree opens a centered dialog with the current checkout selected.
  Closing either pill dialog after pointer activation does not refocus its pill or reopen the
  sidebar tooltip.
  Keyboard-opened editors return focus to their triggering pill.
  The details panel uses the same interactive pill as the sidebar and
  breadcrumb. Thread context menus retain Edit workspace below Rename thread for both local and
  worktree threads.
  Threads in the project's root checkout show Local checkout in that same row, with the existing
  folder icon and access to workspace editing. Drafts awaiting a new worktree do not show that label.
  Existing-thread selection adopts the destination checkout's actual branch; named creation
  uses a same-named new branch based on the thread's original branch. Workspace edits require
  an explicit name for new worktrees, while draft creation keeps the automatic-name option.
  The creation row retains its normal appearance when the name is empty; clicks and Enter
  cannot create a worktree until a required name is supplied.
  Existing-thread changes use the same modal presentation as Rename worktree. Choosing a
  destination only updates the dialog's selection. Cancel, Escape, and outside clicks discard
  unsubmitted changes. The composer keeps its anchored picker and existing dismissal behavior.
  Only the selected thread moves, through the normal metadata update and provider-session detach.
  Selecting a different checkout or creating a worktree shows its destination and explains that
  files and uncommitted changes stay in the original checkout. The footer's Change worktree button
  applies the move without opening a second confirmation. The current checkout cannot be submitted.
  Manual moves require an idle thread and compare its original branch and path on the server.
  The picker's Rename action retains the shared color and directory editor for every thread
  using that checkout.
  Sibling directory checks disable colliding names, and server rejections
  preserve the draft. Stopped worktrees can be renamed while active in the client; running
  agents disable pill actions and workspace editing. Editors already open lock their name, color,
  and submit controls until the run stops. Context-menu requests recheck the thread after selection.
  Successful moves
  update live, archived, and draft thread paths. Failed reference updates can be retried
  without moving the directory twice. Directory listings refresh on opening and after moves.
  Assigned worktrees that Git no longer recognizes show an unavailable-checkout error instead
  of Initialize Git. Their named-worktree pill stays visible independently of Git status.
- Reason: A chosen name must exist before checkout and setup scripts run. The launch passes an
  optional `directoryName` through upstream worktree creation. The chosen name names both the
  physical folder and the common Git branch in all selected repositories. Invalid names and
  existing branches or folders fail without silent suffixes. An empty name retains upstream's
  automatic folder allocation and branch naming. Manual directory rename preserves the branch.
- Scope: `namedWorktreeStore.ts` owns fork-only localStorage choices and colors, scoped by
  environment, project, and actual path. Named-worktree metadata needs no database migration.
  Worktree labels derive from current thread metadata, independently of saved creation choices.
  Existing directories appear with the default color on clients without saved metadata.
  Reuse-list eligibility remains separate from pill visibility. Automatic directories stay out
  of the reuse list unless selected or carrying a saved color, preserving the existing policy.
  `ThreadWorkspaceMenu.tsx` owns existing-thread dialog requests and selection. It composes
  the existing Git creation, status, and metadata commands without adding a separate workspace API.
  The composer and dialog share workspace queries and reuse-list rules through `useWorkspaceChoices`.
  Manual directory renames preserve local colors, and manual removal forgets them.
  Generic color presets and soft-pill components belong to worktree labels.
- Verification: The optional-name color fix passed 17 unit tests, 35 Chromium tests, the web
  typecheck, and targeted lint. It covers color selection without a name, clearing an entered name,
  gray defaults, persistence, and preserving color through automatic directory naming.
  An isolated Browser-panel test with Personal GPT-6-Luna at low effort verified the gray default,
  selected teal without a name, and created a real worktree in a disposable repository. All three
  worktree labels retained teal after automatic directory naming and a page reload.
  Draft editing also selects New worktree on name focus or color-picker opening, saves valid edits
  without closing the menu, and preserves input focus. Browser tests cover dismissal and reopening;
  an isolated client pass verified name editing and a color-only choice after clicking away.
  Pill clicks open Rename worktree, and their context menu opens the change dialog through Change
  worktree. Focused browser tests cover both actions without activating the parent thread;
  an isolated client pass verified sidebar, breadcrumb, and details-panel pills.
  Rename-dialog focus behavior passed 16 focused Chromium tests, the web typecheck, and targeted
  lint. The running isolated client verified pointer dismissal in the sidebar and breadcrumb,
  plus keyboard focus restoration after Escape.
  Change worktree now receives the same trigger-specific focus setting. The combined dialog
  regression pass covered 38 Chromium tests, web typecheck, and targeted lint. The running client
  verified Escape dismissal from sidebar and breadcrumb context menus and keyboard focus return.
  Before fork integration, all 76 focused worktree browser tests and 105 color, display, packaging,
  and desktop identity tests passed, along with the web typecheck and targeted lint.
  Busy-thread restrictions passed 85 focused browser tests and 158 toolbar, context-menu, color,
  and display unit tests. Web typecheck and targeted lint passed. An isolated Personal GPT-6-Luna
  run verified all three pills stay disabled during execution and unlock after completion.
  The centered change dialog passed 72 focused Chromium tests, the web typecheck, and targeted
  lint. The already-running isolated server verified the matching blurred backdrop, cancellation,
  a move to the local checkout and back, and the composer's anchored picker without a backdrop.
  The all-worktree pill and automatic-directory naming follow-up passed 186 focused
  web unit tests, 89 launch-service tests, 54 Chromium tests, nine React Compiler checks, and web
  and server typechecks. Real Git fixtures cover directory moves, occupied destinations, and
  live and archived thread references. Additional cases cover shared active runs, cancellation,
  retries, light gray selection, and rendered pill updates. Targeted lint passed with one existing
  optional-chaining warning in the launch tests. The isolated Browser-panel pass used Personal
  GPT-6-Luna at low effort. It verified a real automatic-directory move, all three pill locations,
  explicit directory preservation, matching colors, reload persistence, both gray swatches, and
  workspace-picker entry points. Git and the isolated database agreed on the new path, and the
  temporary directory was gone. The confirmation follow-up passed 36 focused Chromium tests,
  web typecheck, compiler coverage, and lint. Isolated client checks exercised Proceed and Cancel
  for local, existing, and new checkout selections, creation only after approval, and an uncommitted
  file remaining in its original checkout. No installed-client test ran.
  Earlier scoped web, server, contracts, and client-runtime typechecks and targeted lint
  passed. Picker DOM tests, persistence tests, launch forwarding, real Git worktree creation,
  branch renaming, collisions, and automatic named-directory cleanup passed. The full touched
  server test files also reported two failures in unchanged tests, unusual diff paths and expired
  artifact/log cleanup. An isolated browser pass with Personal GPT-5.6-Terra at low reasoning
  verified named and unnamed creation, setup's initial working directory, generated branch
  renaming, color persistence after reload, reuse, directory renaming, and removal with the
  branch retained. No live database writes or desktop install was used.
  After the upstream merge, 261 focused tests and all four scoped typechecks passed.
  Targeted lint passed with one existing warning. Picker tests use Chromium and the
  upstream React Compiler; real Git tests cover direct creation and automatic cleanup.
  Dropdown focus and the details label passed the scoped web typecheck, targeted lint,
  and 101 toolbar logic tests. All 20 Chromium tests passed across
  the workspace focus, creation row, and panel suites, covering selection focus, keyboard
  navigation, name and color editing, and named-directory visibility and color.
  An isolated dev Browser panel pass verified all four selected workspace states and the
  named-worktree label below the branch, including hiding it for automatic worktrees.
  The follow-up pass verified stable worktree positions, selection in the existing list,
  and the full-width creation highlight with named-input focus preserved.
  Pill integration passed 159 focused unit tests, 30 Chromium tests, scoped web typecheck,
  and targeted lint with three existing unused-import warnings in sidebar logic tests.
  The Browser panel verified matching default and custom colors across the panel, breadcrumb,
  and sidebar, the restored worktree icon, and absence of pills for local and automatic checkouts.
  Shared-editor verification passed 118 focused unit tests and 36 Chromium tests covering
  collisions, server rejection, color-only saves, running-thread guards, and reference-update
  retries. The isolated Browser panel verified all three pill entry points, disabled collision
  submission, real directory moves and restoration, custom-color updates, unchanged branch
  names, draft path updates, and sidebar clicks that preserve the current conversation.
  Rename-menu verification passed 49 focused unit tests, six Chromium dialog tests,
  scoped web typecheck, and targeted lint. The Browser panel verified both right-click
  entry points, matching pencil icons, the dialog title, and no worktree action on local
  or automatically named checkouts.
  Tooltip pills passed the scoped web typecheck and sidebar lint. The isolated Browser panel
  verified their placement below the branch, color, editor entry point, and absence on local and
  automatic checkouts.
  The unavailable-checkout guard passed 83 focused Git-action tests, web typecheck, and lint.
  The isolated Browser panel verified the error and retained pill for a missing checkout,
  and normal Git controls for a healthy checkout. Automated panel browser tests still hit
  the existing mocked-project fixture failures in this checkout.
  Existing-thread workspace editing passed 190 focused tests and all four scoped typechecks.
  Targeted lint passed with one existing server warning. The isolated Browser panel verified
  sidebar and breadcrumb pills, Edit workspace on a local thread, the panel arrow, selected-row
  focus, same-named branch creation from the original branch, actual-branch adoption, moving
  back to the root checkout, and directory renaming through the existing editor. Other threads
  kept their checkout assignments. Automated Chromium suites still have mocked-state fixture
  failures in this checkout; the creation-row suite and picker focus cases passed.
  Required-name editing passed 15 controller tests, eight Chromium creation-row tests,
  scoped web typecheck, and targeted lint. The isolated Browser panel verified that typing
  allows creation and clearing the name blocks it while the row and editor stay usable.
  Standalone dismissal passed five focused Chromium checks, scoped web typecheck, and targeted
  lint. The isolated Browser panel reproduced pointer-leave dismissal from a breadcrumb and
  verified that both breadcrumb and details-panel editing remain open after pointer leave.
  Dismissal discarded an entered name without changing the selected checkout. The Cancel footer
  was removed; the focused dismissal checks still pass using Escape and outside clicks.
  The Local checkout row passed scoped web typecheck and targeted lint. The isolated Browser
  panel verified its folder icon, dropdown arrow, picker access, and selected local checkout;
  the named-worktree pill still renders on a worktree thread.
- Upstream conflict map: Preserve the optional directory-name field in contracts, client launch
  forwarding, and `ThreadLaunchService`. Task folders retain upstream's shared root, relative
  repository paths, common branch, leases, and registry. The narrow extension supplies an explicit
  folder/branch name and coordinates manual root renames across all saved thread paths.
  Ordinary single-repository creation remains in `GitVcsDriverCore`. The picker row, palette, and metadata store are separate fork-owned modules.
  `BranchToolbar`, `WorkspaceMenu`, and the first-send bootstrap in `ChatView` are the web seams.
  Existing-thread editing adds only the optional idle guard to metadata updates in contracts,
  client command forwarding, and the orchestrator; automatic provisioning does not opt into it.

## 2026-10-19 - Reserve database migrations exclusively for upstream

- Upstream baseline: `da7c4f234db3`; reviewed upstream through `325a7e2ae4`.
- Change: Remove the fork-owned `63_RemoveThreadTagEffects` migration and its registration.
  Tag-task cleanup and correction of an already recorded fork entry are separate maintenance,
  never app-startup migrations. Fork guidance prohibits downstream schema changes and migrations,
  including data-only cleanup, reserved numbers, and changes to upstream migration identities.
- Reason: Upstream assigned 63 to `DropUnusedV1Projections`. Our data-only migration claimed the
  same ID and made the migration history incompatible. Keeping upstream merges routine requires
  leaving upstream's entire migration sequence alone.
- Scope: Migration registration, obsolete migration files, and fork operating instructions.
  Existing tag sidecar files remain untouched. An older installed build must be replaced before
  its next launch or it can register the removed fork migration again.
- Verification: All eight focused migration tests, targeted lint, formatting, and diff checks
  passed. The separate repair passed on a consistent snapshot of the real database, including
  repeat execution and rejection of unexpected history, later migrations, remaining tag tasks,
  and trigger side effects. Upstream's actual migration 63 SQL then ran successfully on the
  repaired snapshot, which passed SQLite's integrity check. The authorized live repair created
  a persistent SQLite backup and removed exactly one matching history row in a transaction.
  Live history now ends at 62, with no obsolete tag tasks. No schema or application data changed;
  the running app and agents were not stopped. The installed binary was not rebuilt or replaced.

## 2026-10-19 - Integrate the reviewed upstream batch

- Upstream baseline: `325a7e2ae4bf504cdaeb7b842e88b47f60b4bf59`, 503 upstream commits
  after the previous baseline `da7c4f234db3`. Integration uses the reviewed snapshot on
  `integration/upstream-2026-10-19`. Later upstream commits are outside this batch.
- Keep the fork workspace picker as its own UI component. It uses upstream Git commands,
  permissions, and thread metadata updates. Adopt upstream's quiet thread subscriptions and
  workspace shortcut hint. Keep named directories, colors, rename and reuse controls, and
  editing an existing thread's workspace. There is no second picker or new preference.
- Keep grouped workspace cards and Postponed. Combine their row actions with upstream's
  metadata grid, parent highlighting, shared timer subscriptions, pin placement, and drag fixes.
  Keep Continue Workspace, project switching, custom shortcuts, and percent references while
  adopting upstream's command-palette navigation and state changes.
- Keep side chats, transient cleanup, owner context, and selected-text draft actions. Integrate
  upstream's timeline structure, selection visibility fixes, panel behavior, and reduced-motion
  navigation. Preserve upstream's closed-panel dismissal metadata across reloads while excluding
  transient chats from persisted panel preferences.
- Combine upstream's conditional table expansion control with the fork's fit-width wrapped
  tables. Keep per-account Cost and Tokens exclusions alongside upstream's Limits deduplication.
  Keep server-side Stop target resolution beyond loaded history and late Codex terminal handles
  alongside upstream's running-state and delegated-follow-up fixes.
- Keep fork branding, hover sidebar, visualization-marker handling, and packaging identity.
  Apply upstream's explicit null publishing configuration as well as the fork update-feed guard.
  Upstream migrations 63 and 64 arrive unchanged. No fork migration or startup repair was added.
- Verification: Focused server, provider, persistence, web logic, contracts, packaging, and
  Chromium tests passed. Scoped server, web, desktop, mobile, contracts, and client-runtime
  typechecks, targeted lint and React Compiler checks, and web and server production builds
  passed. The isolated Browser-panel pass covered picker reuse, named worktree creation with
  color, existing-thread workspace moves, Continue Workspace with unsent drafts, grouping
  preference changes, Postponed and its reverse action, side-chat rendering and closure, and
  selected text opening an unsent new-thread draft. No provider turn was sent. The isolated
  database applied upstream migrations 63 and 64 and passed integrity and foreign-key checks.
  Native Electron and mobile clients and remote connection modes were not exercised.

## 2026-10-22 - Seal local macOS release bundles

- Upstream baseline: `da7c4f234db3`, integrated in `415aa0dfa4`.
- Local macOS packaging now explicitly ad-hoc signs the complete bundle, disables hardened
  runtime for that signing mode, and skips notarization. Developer ID builds retain their
  existing signing hook and entitlements.
- Electron-builder 26 skips signing when no identity is selected. The resulting fork artifact
  retained an invalid executable signature and macOS reported it as damaged. Packaging now runs
  strict, recursive bundle-signature verification before copying artifacts into the release
  directory. The release runbook requires verification of both the ZIP and DMG app copies.
- Verification: 88 focused packaging and desktop identity tests passed, including a real macOS
  fixture that verifies a sealed app and rejects a modified resource. The scripts type check and
  targeted lint passed. Ad-hoc signing does not provide Apple Developer ID trust or notarization.

## 2026-10-23 - Match HTML preview permissions to published pages

- Upstream baseline: `325a7e2ae4`.
- Change: Headless HTML preview and published HTML assets share the same document sandbox
  policy. Tool instructions explain that cookies and browser storage are unavailable and state
  the 512,000-character input limit.
- Reason: A generated walkthrough passed preview but rendered blank inside its thread because
  an unguarded `localStorage` read stopped its script. Preview now reports that same error.
  Published-page permissions remain unchanged.
- Verification: All 46 focused HTML rendering and HTTP tests passed with the real headless
  browser, including a regression test for blocked storage access. Server typecheck, targeted
  lint, formatting, and diff checks passed. An isolated copy of the thread reproduced the blank
  page; guarding preference access repaired that copy. Browser checks covered inline and full
  screen display, split diffs, theme switching, and section controls. The original HTML produced
  storage errors in the updated preview; the repaired copy produced none. Live thread data and
  attachments were not modified. Native clients and remote connection modes were not exercised.

## 2026-10-24 - Integrate upstream through d53873b6a4

- Upstream baseline: `d53873b6a4799e87afd63c8d288ef0089f5a3748`, following
  `325a7e2ae4bf504cdaeb7b842e88b47f60b4bf59`. Integrates 892 upstream commits on
  `review-upstream-main-changes`, starting from fork commit `c2260cbd9ebc`.
- Adopt upstream's public `thread.stop` command and capability. Remove the fork's optional-run
  interrupt protocol. Preserve late Codex terminal handles and the regression that stops
  background commands beyond the client's loaded history.
- Keep narrow-lane table wrapping, scoped percent references, named and colored worktrees,
  workspace editing and grouping, Postponed, side chats, owner context, transient native-history
  cleanup, selected-text actions, usage exclusions, navigation shortcuts, and Fork identity.
  Move their integration points into upstream's extracted sidebar, timeline, composer, and
  lifecycle modules. Preserve upstream's quiet subscriptions, indexed search, and Undo plans.
- Normal desktop artifact builds now use upstream's temporary version alignment and checkout
  lock. Retain Fork Connect defaults, update-feed suppression, ad-hoc signing, and strict bundle
  signature verification. Update the release procedure to rely on the builder's manifest restore.
- Adopt upstream test pruning without restoring unrelated cases. Retained browser regressions
  use disposable renders and direct browser input under the new test rules. Remove unused
  test-only exports left by the pruning. Upstream migrations 65 through 69 arrive unchanged.
- Verification: 2,488 focused tests and React Compiler cases passed, including 364 server
  orchestration/worktree/cleanup cases, 173 provider/HTTP/usage cases, 586 web unit cases,
  18 client-runtime cases, 148 shared/contracts/packaging cases, 9 desktop cases, and 1,190
  compiler cases. Five opt-in native-provider cases skipped. Scoped server, web, mobile,
  desktop, contracts, shared, client-runtime, and scripts typechecks passed. Targeted lint,
  formatting, export checks, and web/server production builds passed.
- Browser verification after approval: all 150 retained browser cases across 13 fork-modified
  test files passed. The 18 picker unit cases include failures reproduced before the fix for
  selecting `%` and `%%` results. Both now use the same context-record path as upstream's `@`
  results. Busy worktree pills let Escape dismiss their disabled-action context menu. The
  existing browser case reproduced the swallowed Escape before the fix and passed afterward.
- Keep test state local to disposable fixtures, mount the router before acquiring driven fake
  timers, and use an observable focus assertion instead of frame polling. Register the
  filename-launched transient deletion worker as a Knip entry and remove the unused upstream
  Previous worktree rendering helper. Scoped checks passed format, lint, two package
  typechecks, and 123 adjacent tests; both full Knip passes passed after the unused-file fixes.
- The integrated Browser-panel pass used isolated worktree data copied read-only from stopped
  threads. Verified project and environment percent references inserting thread chips, side-chat
  creation and closure, Postpone and Un-postpone, and Settle and Un-settle. The dev copy applied
  upstream migrations 65 through 69 and recovered with no active runs or pending effects.
- Limits: No live provider turns, live-data writes, native builds, installers, or publication.
  Native clients and remote connection modes were not exercised. Browser-panel screenshot
  capture timed out; the integrated checks used rendered DOM and interaction state.

## 2026-10-24 - Keep visualization storage in memory

- Upstream baseline: `d53873b6a4`.
- HTML previews and visual replies now provide page-local `localStorage`, including method
  and property access. Each fresh page starts empty. Native cookies and session storage remain
  blocked by the existing sandbox.
- Inline HTML delivery adds the same shim to saved attachments and file previews without
  rewriting their source files. Downloads preserve the original bytes. Transformation uses
  the existing 25 MiB render limit and the validated file descriptor when available.
- Reason: The visualize template reads storage during startup, which previously stopped its
  rendering in an opaque-origin frame. The in-memory store also survives compressed pages
  replacing their document with `document.write()`.
- Verification: 75 focused shared, HTML-rendering, asset-access, and HTTP tests passed, including
  real headless regressions that failed before the fix. Scoped server/shared typechecks, lint,
  formatting, and diff checks passed. The exact previously blank attachment rendered at
  3,614 pixels with no console errors after compatibility injection. Installed app bundles,
  live attachments, and native clients were not changed.

## 2026-10-25 - Cite rendered HTML passages

- Reason: Ask about a specific passage in a rendered visualization with its source and optional comment, just as in ordinary assistant text.

- Upstream baseline: `d53873b6a4`.
- Web and desktop HTML previews use the regular citation controls, comments, and source navigation.
  New v2 citations identify either an assistant message or an HTML attachment. Saved v1 links
  remain readable without rewriting conversations or adding a database migration.
- Provider input expands citations into readable quotes, comments, and source metadata. Stored
  messages keep their citation links. HTML citations include the attachment title and identity,
  without sending the entire document. Mobile continues displaying quotes and comments.
- Serve-time injection supports existing HTML previews and compressed pages that replace their
  document. The iframe keeps its opaque origin. Fullscreen citations return to the composer.
- Verification: Regression tests fail against the original codec and provider delivery path.
  Focused tests cover sandbox selection, source identity, comments, reload, changed passages,
  document replacement, legacy links, and unchanged download bytes. Changed-file checks cover
  formatting, lint, unused exports and dependencies, affected typechecks, and adjacent tests.
- Integrated Browser-panel verification used an isolated data copy and the original Epic 13
  attachment. Inline and fullscreen Cite, comments, new-thread handoff, ordinary message Cite,
  reload, and cross-thread source navigation passed. A Personal GPT-6-Luna turn returned the
  exact quote, HTML attachment kind, title, ID, and saved comment. The live install was unchanged.

## 2026-10-25 - Integrate upstream through 03d1a90915

- Upstream baseline: `03d1a909153d593805a80b4c691eda31ac3f3c46`, 131 commits after
  `d53873b6a4799e87afd63c8d288ef0089f5a3748`. Merge on
  `integration/upstream-2026-10-25` from fork commit `a61fc6f61c59`. Leave `fork` and
  `main` unchanged. Upstream migrations arrive unchanged, with no fork migration.
- Keep named and colored worktrees, workspace editing and grouping, Postponed, side chats,
  transient history cleanup, scoped percent references, selected-text actions, HTML citations
  and storage compatibility, navigation shortcuts, usage exclusions, narrow tables, and Fork
  identity. Upstream main does not include its separate side-chats development branch.
- Adapt the shared fork workspace header to the redesign's project-icon and text styling.
  Worktree pills retain their chosen colors. Keep grouped card boundaries, section counts,
  postponed markers, and hover actions alongside upstream's inbox returns and paged Settled
  shelf. Percent pickers use upstream's thread search while retaining project/environment scope.
- Move Fork settings into upstream's chat settings route layout. Keep guest sharing actions
  alongside fork workspace and side-chat actions. Register retained fork effects in upstream's
  new effect budget and shorten merge-sensitive comments without dropping their constraints.
- Fix a browser-test state leak: workspace menu fixtures reset named-worktree choices before
  mounting. The combined browser run reproduced a color assertion failure before this reset;
  all retained browser files passed together afterward.
- Automated verification: 743 web unit tests, 214 shared/contracts/client/packaging tests,
  162 retained browser tests, four additional Undo/provider-settings browser tests, and 49
  selected React Compiler cases passed. The real headless browser passed all 12 HTML-rendering
  cases. Server suites passed 662 cases, with ten opt-in cases skipped and one failure below.
- Scoped contracts, shared, client-runtime, server, web, desktop, and mobile typechecks passed.
  Web and server production bundles passed, including the transient deletion worker. Targeted
  formatting and lint passed with existing warnings. Scoped unused-file/dependency and export
  checks passed. `check:changed` expanded the integration into all packages, so verification used
  explicit affected-package checks instead of completing a repo-wide run.
- Integrated Browser-panel verification used 172 copied stopped threads across five projects,
  copied HTML attachments, and a disposable Git project. Checked redesign off and on, light
  and dark appearance, workspace grouping and individual cards, create/reuse/rename/color,
  all three pill locations, bulk Postpone/Un-postpone and Settle, button and keyboard Undo,
  F2 rename, continue-workspace creation, selected-text side-chat reuse, citations/comments,
  project/environment percent chips, Cmd+W panel closure, hover reveal/dismissal, and account
  usage inclusion round trips. Fork branding fixtures verified H3/T3, both Forge images, and
  persistence after reload. Inline HTML citation selection used a temporary sandbox driver.
- Personal GPT-6-Luna with low reasoning completed short main and side-chat fixture turns.
  Locally inspected owner metadata and confirmed transient thread deletion and an empty
  client cleanup registry. An attempted provider read of the owning thread did not run:
  automatic approval review rejected disclosure of a separate private conversation.
- Limits: the unchanged cleanup case `compares the checked-out branch without a full status`
  expects a corrupt Git file to report `kept`; this host reports `failed` with Git's invalid
  repository diagnostic. The checkout remains untouched. Browser screenshots timed out and
  requested viewport resizing did not change the measured page width. Narrow wrapping has
  focused browser coverage, not a completed integrated narrow-viewport pass. Native Electron,
  mobile runtime, remote/relay/tunnel, and installers were not exercised. No live-state writes,
  installed-app changes, push, PR, or publication occurred.

## 2026-10-25 - Keep hidden sidebar actions out of the row layout

- Reason: Use the full row width for idle metadata and reveal actions only when they can be used.

- Upstream baseline: `03d1a90915`.
- Hidden row actions no longer reserve width beside timestamps and provider icons. Hover,
  keyboard focus, and an open Snooze menu put the controls into the layout. Metadata leaves
  the layout while the controls replace it; single-card Woke notifications remain available.
  Remove the opacity crossfade so the two clusters do not overlap during the layout change.
- Browser-panel checks covered grouped and individual cards with redesign off and on,
  keyboard entry into hidden actions, hover exit, and an open Snooze menu. Idle metadata
  reaches the same right edge instead of leaving 109 pixels for hidden controls. Screenshot
  capture still timed out, so visual verification used rendered geometry and computed styles.
  `check:changed HEAD` passed formatting, lint, both unused-code checks, and affected-package
  typechecks. Diff checks passed. No UI test was added for this visual layout fix.

## 2026-10-31 - Adopt upstream side chats, tables, and appearance controls

- Upstream baseline: `15fe283272`, following `03d1a909153d`. Integrates 1,078 upstream
  commits on `integration/upstream-2026-10-31`, starting from fork commit `6d17da0c4b`.
- Replaced the fork side-chat implementation with upstream's native side chats. Removed the
  transient registry, provider-history deletion, context injection, replacement/reuse behavior,
  sidebar side-chat actions and indicators, compact-chat renderer, and fork side-chat shortcut.
  Selected-text actions remain. Each side-chat selection opens a native tab with an unsent
  citation draft; the new-thread action keeps its quote and source-thread reference.
- Adopted upstream Markdown tables without downstream renderer or stylesheet changes. Adopted
  upstream's environment artwork chooser, with Forge artwork as the default for Fork builds.
  Users can choose other artwork, the version pill, or none. Fork artwork uses the theme's text
  colors and fits upstream's compact send-button artwork without stretching past its bounds.
- Preserved named and colored worktrees, directory rename and reuse, existing-thread workspace
  editing, workspace grouping, Postponed, Undo restoration, project navigation, custom shortcuts,
  prompt navigation, scoped/global thread references, account usage exclusions, HTML citations
  and preview storage compatibility, H3, Fork identity, and local macOS signature verification.
  Adapted selection handling to React Compiler and retained upstream's native panel lifecycle.
- Verification: 1,548 focused regression tests passed, with five opt-in cases skipped. One
  existing macOS storage-cleanup test still fails when its deliberately corrupted Git file
  produces a failure rather than the expected kept result. The cleanup implementation matches
  upstream. All 172 focused Chromium cases passed, including native side-chat selection drafts,
  workspace dialogs, selection actions, Markdown, HTML frames, shortcuts, and panel behavior.
  Fork component compiler coverage, affected package and scripts typechecks, targeted lint,
  unused-file/dependency/export checks, and web/server bundles passed.
- The integrated Browser-panel pass used isolated copied stopped-thread data and a disposable
  Git project. Personal with Luna at low effort completed main and native side-chat turns.
  Verified both selection actions, native Bring back and side-chat history, Markdown tables,
  F2, Postpone/restore, settlement/Undo, continue-workspace drafts, worktree creation, switching,
  reuse, directory rename and color selection, scoped/global references, project filtering and
  clearing, usage inclusion toggling, grouping and H3 settings, and light/dark artwork choices.
  Layout bounds and page overflow were checked. Screenshot and recording capture timed out, so
  no screenshot-based visual sign-off is claimed. Native mobile UI, installed Electron shell,
  installers, and remote/tunnel modes were not exercised. No live database or release channel
  was changed. Nothing was published.

## 2026-10-31 - Comment before asking about a selection in side chat

- Upstream baseline: `5fe18d79ac`.
- Reason: Add a question to a selected passage before opening its side chat, without sending
  immediately or losing the source citation.
- Ask in side chat now opens Cite's optional comment editor at the selected passage.
  Save attaches the comment to the original citation and opens an unsent side-chat draft.
  Cancel creates no side chat. Reuse the comment editor, dismissal rules, source highlight,
  and shared popup anchor for assistant messages and HTML previews. New-thread selection
  actions keep their existing behavior. Web and desktop share this toolbar; mobile is unchanged.
- Verification: reproduced immediate creation before the comment step; focused browser
  coverage checks save with a comment, blank save, cancel, and preserved selection identity.
  Citation-chip, HTML-bridge, side-chat, and selected-text prompt tests passed. Web typecheck
  and targeted lint passed. The isolated dev client confirmed popup focus, source highlighting,
  text entry, Escape cancellation, and highlight cleanup. No live provider calls or live-state writes.

## 2026-10-31 - Restore the side-chat action and shortcut

- Upstream baseline: `5fe18d79ac`.
- Reason: Open a native side chat from the keyboard or command palette, including saved bindings
  from earlier fork versions, without discarding the parent draft.
- Restore the `chat.newSide` command ID so existing saved shortcuts remain valid.
  New configurations default to Mod+T outside terminals and previews. Expose
  Chat: Start Side Chat in Keybindings and Start side chat in the command palette.
- Keyboard and palette creation use the same side-chat hook as `/side` and the right
  panel, opening an unsent tab with the existing permission and source-thread guards.
  Web and desktop share the action. Mobile's native side-chat controls are unchanged.
- Verification: reproduced missing Mod+T resolution before the fix; 91 focused shortcut,
  settings, server-default synchronization, and contracts tests plus 15 browser tests passed.
  The browser side-chat case presses Cmd+T and checks a new unsent tab while retaining the
  parent composer's text. Contracts/shared/web typechecks and targeted lint passed.
  The isolated dev client confirmed the saved legacy binding, settings label, and palette
  action. Provider calls were mocked; Personal was unavailable in dev. No live-state writes.

## 2026-10-31 - Keep Settled project icons in color

- Reason: Keep projects recognizable in Settled and search results without dimming their identifying colors.

- Upstream baseline: `5fe18d79ac`.
- Keep Settled project icons in full color, including search results. Remove the blanket
  descendant text override so each control keeps its own color. Match upstream's muted
  title color for receded Settled rows.
- Keep the existing worktree-pill prefix before compact-row titles. Fork UI Changes
  is independent of these icon-color corrections.
- Verification: 92 focused sidebar/worktree-display tests; web typecheck; targeted format
  and lint. A separate dev server used a disposable copy of development state with short,
  long, missing-pill, and long-worktree-name fixtures. Before/after captures and geometry
  checks covered 256px and 440px sidebars, light/dark appearance, idle icon colors, and
  opening/cancelling Rename without navigating the thread. The pill-layout experiment
  was reverted after visual review; web typecheck and lint passed after restoring the prefix.
  No provider turns, live-state writes, or publication.

## 2026-10-31 - Reconcile workspace cards with upstream

- Reason: Keep grouped workspace cards consistent with upstream typography and project identity while showing shared checkout context once.

- Upstream baseline: `5fe18d79ac`. Its sidebar card code is unchanged from `15fe283272`.
- Remove the redesign's stale grayscale icon rule and conflicting typography classes from
  the fork's shared workspace header and branch footer. Reuse upstream's metadata and
  title-line icons for single cards, including compact cards without branch metadata.
- Keep workspace grouping, card actions, and worktree pills. Workspace grouping controls
  the grouped layout; these upstream corrections do not depend on Fork UI Changes.
  Web and desktop share this component. Mobile is unchanged.
- Verification: 107 focused sidebar logic, grouping, and postponed tests; web typecheck;
  targeted formatting and lint. The isolated dev server verified grouped and single cards,
  grouping off/on, independence from Fork UI Changes, idle icon colors, the workspace
  Snooze menu, and light/dark appearance. Before/after captures confirm removal of grayscale
  and the empty metadata row. No provider turns, live-state writes, or publication.

## 2026-10-31 - Gate new Fork interface tweaks

- Reason: Let users disable new Fork interface tweaks without losing independent workspace grouping or branding choices.

- Upstream baseline: `15fe283272`.
- Add the device-local Fork UI Changes toggle in Settings → Fork, enabled by default
  for existing and new preferences. Gate new Fork interface tweaks behind this setting.
  Existing workspace grouping and wordmark preferences remain independent.
- Restore horizontal lines beside sidebar shelf labels and counts while enabled.
  Disabling the toggle restores upstream's hidden lines. Web and desktop share these
  headers; mobile's separate sidebar is unchanged.
- Verification: 80 focused contracts, settings persistence, and settings search tests;
  contracts/web typechecks; targeted formatting and lint. An isolated dev server and
  Browser panel verified both Postponed and Settled, expanded and collapsed states,
  immediate toggle updates, both saved values after reload, and reset to the enabled
  default. Captured light/dark appearance and enabled/disabled states. No provider turns,
  live-state writes, installed-app changes, or publication.

## 2026-10-31 - Choose workspace colors from the first prompt

- Reason: Identify workspaces by purpose without manually choosing a color every time. Let first-prompt rules choose the color, with a predictable fallback.

- Upstream baseline: `15fe283272`. Adds device-local default and fallback workspace colors,
  Random selection from the nine presets, and Auto rules classified from the first prompt
  and project context. Auto uses the title-generation model selection and keeps fork metadata
  outside upstream's database schema.
- The workspace picker, edit dialog, and Fork settings share one palette with tooltips,
  evenly spaced choices, and full-width custom editors. Settings support custom hex colors.
- Verification: focused settings and workspace regressions, affected package typechecks, lint,
  and compiler coverage passed. Six live color evaluations passed on Personal with Luna Low,
  including custom fallback and prompt-injection cases. Browser-panel captures verified settings,
  workspace selection, editing, persistence, and Custom-open layouts at 110% text and 768px width.
  Native mobile, installed desktop launch, and remote connections were not exercised.

## 2026-11-03 - Integrate upstream through cefb544af3

- Upstream baseline: `cefb544af3c98224874419198c0359b652ca3c94`, 482 commits after
  `15fe2832727893cbdd2214383f9f971474849695`. Local merge `3236ab0e6a` starts from
  `b7c2eb9c1a` on `review-upstream-commits`. Shared `main` and `fork` remain unchanged.
  Upstream migrations match the reviewed upstream snapshot, with no fork migration.
- Retain fork behavior on upstream's updated components and services. Side chats keep parent
  permission inheritance inside upstream's managed-policy checks. A regression test verifies
  rejection when the inherited mode exceeds the organization ceiling. Preserve account usage
  exclusions alongside upstream provider/model filters, workspace management and grouping,
  Postponed, selection actions, HTML citations, navigation, colors, and Fork identity.
- Preserve upstream's secure randomness, nonblocking session scanning, sidebar accessibility,
  citation direction, visible-thread selectors, and desktop bytecode preparation. Adapt fork
  test layers to Effect 4.1.2 and update the measured MCP schema budget. No incoming feature
  replaces a maintained fork feature in this batch.
- Changed-file verification against the pinned upstream ancestor passed formatting, lint,
  unused-code/dependency/export checks, GraphQL checks, affected typechecks, and 113 fork
  React Compiler cases. Tests passed 2,714 cases, skipped five, and failed two cases below.
  Web and server production bundles passed. Focused permission and adapter reruns passed.
- The isolated dev server used copied stopped-thread data and a disposable Git project.
  Verified worktree rename and shared path updates, existing-thread workspace changes,
  removal of a detached disposable worktree, grouped/single cards, Postponed restoration on
  a new message, settlement/Undo, F2, scoped/global thread-reference insertion, project
  switching/filter clearing, prompt navigation, hover reveal, account inclusion toggles,
  Auto color match/fallback, and saved Fork settings/reset. Personal with Luna Low completed
  main and side-chat turns; the side chat retained Full access on its first turn. Selected-text
  actions retained unsent citations/comments and new-thread source context. Rendered HTML
  verified sandboxed scripts, storage compatibility, and citation source/comment identity.
  Forge light/dark assets loaded. Settings had no horizontal overflow at 530px.
- Two tests remain unresolved. The previously recorded storage-cleanup case expects a corrupt
  Git file to produce `kept`; this host produces `failed`. An incoming session-scanner test
  returns no remote for an unblocked neighboring repository while another read is blocked.
  The same focused test fails with the scanner source restored byte-for-byte from upstream.
  Neither failure demonstrates a fork regression; the changed-file check is still not green.
- Browser capture initially timed out while clicks and page reads worked. Closing and reopening
  the Browser panel restored capture; another browser was unnecessary. Retained 25 before
  captures and matching after states, plus dark artwork and rendered H3/T3 component captures.
  Compared the controls, dialogs, pills, grouped cards, notices, pickers, and HTML panels.
  No fork-specific layout regression was found. Before images are blurry, so these comparisons
  establish layout and control consistency rather than pixel equality. Two blank before
  branding fixtures do not count as evidence; rendered H3/T3 and Forge passed afterward in
  light and dark modes using the application's React runtime.
- Native mobile UI, installed Electron shell, installers, and remote/tunnel connections were
  not exercised in this pass. Background-command stopping, delegate worktree cleanup, and
  desktop packaging used automated coverage rather than new live workflows. No live database,
  installed app, or shared release branch changed. Nothing was published.
- Updated channel guidance: `fork` is continuous and `main` is stable, at or behind `fork`.
  Added missing maintained-feature intent and the reusable [upstream merge procedure](upstream-merges.md).

## 2026-11-03 - Restore clicks in the hover sidebar

- Upstream baseline: `cefb544af3`. Apply on top of fork commit `39290a8eb9`.
- Upstream's collapsed sidebar wrapper stayed inert during hover reveal, blocking clicks
  throughout the panel. Clear the wrapper's inert state while the hover panel is open.
  Web and desktop share the fix; native mobile is unchanged.
- Verification: the new Chromium regression failed before the fix. All 18 focused sidebar
  and hover tests passed afterward, including clicks, dismissal, and the saved collapsed state.
  Installed desktop verification was not run.

## 2026-11-03 - Choose between H3 and upstream workspace pickers

- Fork settings now includes Enable H3 Workspace picker, enabled by default and saved on this
  device. Turning it off restores upstream's local, new, and previous-worktree choices in the
  composer and details panel. Pending H3 names and creation colors do not affect T3 mode.
- Web and desktop share the preference and picker components. Native mobile is unchanged.
- Verification: focused settings and Chromium tests, web typecheck, and targeted lint passed.

## 2026-11-03 - Manage and clean worktrees in Fork settings

- Upstream baseline: `cefb544af3`. Applied on fork commit `5e59793252`.
- Add Fork - Worktrees directly below Fork, with the existing project and environment
  selectors, grouped checkout rows, shared management actions, and thread inactivity.
  The existing Fork settings page stays intact. Web and desktop share this page;
  native mobile navigation is unchanged.
- Cleanup mode adds row and group selection, per-worktree reclaimable-space estimates,
  and a selected total in the search row without shifting the tables. Exclude project
  checkouts and repository main directories from this management list. Reuse the server's
  bounded disk measurement, excluding shared hardlinks and dependency stores, through an
  authorized read-only RPC with cached sizes.
  Unknown sizes remain explicit. No database migration or new persistence is needed.
- Size measurements never control selection or removal. Identify main checkouts through
  Git's worktree listing and use only already available estimates in confirmations.
- Fork listing, size, and rename use `fork.worktrees.*` RPCs and separate contracts.
  Advertise `capabilities.fork.worktrees.apiVersion = 1`; clients reject missing or unknown
  versions before sending these requests. Main-checkout metadata stays out of upstream's
  `vcs.listRefs` response. Rename entry points and settings are gated per environment;
  upstream deletion retains its existing payload and permission requirements.
- Confirm destructive cleanup once, explicitly warn about uncommitted changes, and
  recheck each target before removal. Protect project checkouts and running agents.
  Newly dirty or failed targets stay selected. Keep Git branches and thread history.
- Verification: focused cleanup and allocation tests, affected typechecks, lint, and
  React Compiler coverage passed. The isolated browser verified selection, totals,
  warning cancellation, successful clean batch removal with branches retained, and
  narrow layouts. Changed-file checks still reproduce the existing corrupt Git-file
  storage-cleanup failure recorded below. Native desktop and remote connections were
  not exercised. No live state or installed app changed.

## 2026-11-04 - Add a macOS desktop release channel

- Upstream baseline remains `15fe283272`. Stable Fork releases use a local `main` snapshot,
  numeric `-fork.N` versions, and `fork-v` tags. A preparation command builds in a disposable
  sibling worktree and writes the DMGs, ZIPs, checksums, release notes, and update manifest.
  It does not tag, publish, move shared branches, build mobile, or deploy upstream services.
- macOS Fork checks a fork-owned manifest on the Latest GitHub Release. Existing sidebar and
  Settings actions open the exact version's DMG in the browser, with manual replacement
  instructions. Native automatic installation and upstream track switching remain unavailable
  for this distribution mode. Remote update requests fail with manual installation guidance.
- Ad-hoc signing and the shared runtime data directory remain unchanged. Existing Fork builds
  need one manual update before they can discover releases.
- Verification: 80 focused updater, remote update, startup recovery, link, and Chromium sidebar
  tests passed. Type checks, unused-code checks, and affected React compiler checks passed.
  The preparation command help ran successfully. A packaged desktop build, native installation,
  and a published two-version update were not exercised. Nothing was published.

## 2026-11-04 - Rehearse the local desktop update channel

- Added a loopback update fixture using the existing mock-update flags. It requires an absolute
  test home outside the daily-use T3 directory and isolates Electron profiles below that home,
  so packaged copies can be tested without sharing the installed app's browser databases.
  Managed update policy takes precedence. Added updater diagnostics and a clock-controlled
  startup/polling regression case.
- Built Apple Silicon test versions `0.1.0-fork.900001` and `0.1.0-fork.900002`. Verified DMG
  integrity and strict recursive app signatures for the DMG and ZIP copies. Downloaded B from
  the loopback server, matched its SHA-256 to the build artifact, and replaced only the temporary
  test installation with B. Both the test database and Electron profile remained under the
  temporary rehearsal directory. No installed app, shared branch, tag, or release was changed.
- The native A app offered the manual DMG download in Settings; B showed the exact new version
  and Up to Date using the same isolated profile. A macOS Keychain approval prompt for
  `t3code Safe Storage` blocked relaunches until the developer approved it. Isolating the profile
  does not isolate the system Keychain.
- Fixed a sidebar priority bug found during native verification: pending provider updates could
  hide an available manual Fork download. A failing Chromium regression now passes alongside
  the existing sidebar cases. The fix is in source and is not included in these earlier DMGs.
- Verification: 62 focused updater, environment-isolation, and fixture-server tests and all five
  sidebar Chromium cases passed; affected type checks and lint passed. The developer authorized
  live browser use after the Browser panel reported unavailable. The current UI and real updater
  service were also exercised through a temporary loopback-only Electron bridge adapter. Browser
  download approval was declined, so the actual download click remains unverified and was not
  retried. The earlier HTTP download and checksum check are separate evidence.

## 2026-11-04 - Publish stable Fork releases from main

- `making-fork-releases.md` is the release runbook linked from the fork instructions. It covers
  committing and testing work, merging into `fork`, promoting the pinned snapshot to `main`,
  building in a disposable checkout, verifying both artifacts, and publishing the complete
  release and update manifest as Latest. The old duplicated procedure was removed.
- Prepared server bytecode now seeds independent runtime cache files. Older symlinks and hard
  links are removed from that runtime cache before seeding, including entries no longer present
  in the release manifest. Runtime writes must not alter a signed app bundle after installation.
  A regression reproduced writes into shipped resources before the fix and now checks both
  in-place rewrites and upgrades from linked caches.

## 2026-11-04 - Count older settled threads in worktree settings

- Upstream baseline remains `15fe283272`. Worktree settings read activity for the listed worktree paths
  across projects through `fork.worktrees.activity`, including older settled and archived threads.
  The sidebar's paginated thread list no longer determines whether a worktree has threads.
  Inactivity sorting uses the same summary, and failed reads cannot produce "No threads".
- The additive read RPC requires orchestration read permission and returns only worktree paths
  and activity timestamps. Cleanup policies and persisted thread associations remain unchanged.
- Verification: the regression failed before the fix. Changed-file checks passed formatting,
  lint, unused-code checks, affected-package type checks, and React compiler checks. Of 214
  focused tests, 213 passed. The Git cleanup case "compares the checked-out branch without a
  full status" also fails against unchanged HEAD sources.
- Browser-panel verification used isolated `.t3` state with 63 settled threads and older
  entries still behind "Show 25 more". Both parent-project and subproject rows showed
  `thread-grouping` at 18 days and the older review worktree at 11 days. A genuinely unused
  fixture kept "No threads". The shared-project lookup regression failed before its fix and passed
  afterward. The live database and installed app were unchanged.

## 2026-11-04 - Stream worktree size estimates from background workers

- Replace per-row size RPCs in Fork settings with a typed `fork.worktrees.subscribeMeasurements`
  stream. Initial snapshots return cached estimates or queued states immediately. Two server-owned
  workers scan registered linked worktrees and publish updates. Deduplicate overlapping clients,
  retain stale bytes during refresh, and bound cached and queued targets to 256 per environment.
  Completed estimates stay fresh for five minutes. Service shutdown stops workers and subscriptions.
- Keep the original size RPC and API version for older clients. Advertise the additive
  `sizeSubscription` capability; clients connected to older servers show unavailable estimates
  instead of issuing slow size RPCs. Batch large requests and route each subscription to its environment.
- State, queued work, and results exist only in memory. Add no migrations, database fields,
  persisted effects, or global protocol version changes. The fork-owned service and RPC names
  keep the feature removable without database maintenance.
- Verify with gated synthetic scans, capability and authorization tests, and a real disposable
  Git worktree containing hardlinks and symlinks. Existing worktrees and installed apps are
  untouched. Web and desktop share the UI; native mobile navigation is unchanged.
- Verification: all 34 focused tests and the disposable-worktree scan passed. Changed-file
  checks passed format, lint, dependency checks, affected typechecks, and React Compiler
  checks. Of 272 selected tests, 271 passed; the documented corrupt Git-file case remains
  the only failure.

## 2026-11-04 - Show associated thread settlement in worktree settings

- Add Threads beside Git status, with column help and narrow-layout text. Active means at least
  one associated thread is not marked settled; Settled requires all associated threads to be
  marked settled. Worktrees without associations say No threads.
- Extend the existing activity response with an optional settlement summary across projects,
  including older settled and archived threads. Older servers remain compatible and show
  Unavailable when they cannot supply the summary. No additional RPC or disk scan is needed.
- Web and desktop share the column; native mobile navigation is unchanged. Focused summary and
  label tests, lint, and contracts, server, and web typechecks passed. The Browser panel reported
  unavailable, so integrated visual verification could not run.

## 2026-11-04 - Apply automatic cleanup to shared worktrees

- Upstream baseline: `cefb544af3`. Remove upstream's single-owner requirement for automatic
  cleanup of worktrees shared by independent threads. Use the newest activity and latest
  required settlement across the worktree, including archived threads. Preserve native
  subagent and side-chat settlement inheritance within each complete family.
- Require every associated project's policy to permit removal. Keep the strictest local-file
  protection, check all threads for pending work, and recheck membership, activity, settlement,
  project policies, sessions, and Git state before removal. Deletion cleanup groups deleted
  threads by path and waits for every deletion effect; deleting one independent thread does
  not remove another's checkout.
- Server behavior applies to web, desktop, mobile, and remote connections without new RPCs,
  settings, or persistence. Verification uses synthetic threads and disposable Git repositories;
  no existing worktrees or live data are removed. The shared-worktree matrix passed all 34
  cases, including real Git removal, retained branches, merge evidence, and race guards.
  Changed-file checks passed format, lint, dependency checks, affected typechecks, and React
  Compiler checks. Of 248 selected tests, 247 passed; the previously documented corrupt
  Git-file test remains the only failure. The final second-owner deletion-effect cases passed.

## 2026-11-04 - Match worktree status to cleanup protection

- Reason: Worktree Settings showed completed subagents as Active and treated every untracked
  file as Dirty, even when cleanup was configured to remove untracked files.
- Upstream baseline is `cefb544af3`. The list uses cleanup's settlement inheritance and
  local-file inspection. Shared worktrees use their most protective project policy, including
  deleted owners whose cleanup still controls the checkout. A fork-only read RPC advertises
  support through an additive capability; older servers show Unavailable instead of guessing.
- Protection refreshes when cleanup settings change and periodically while the page is open.
  Tooltips explain the protection reason and distinguish file protection from deletion eligibility.
- Verification: policy, shared-project, failed-inspection, permission, and capability regressions
  passed, along with affected type checks, lint, formatting, unused-code and React compiler checks.
  The broader run passed 300 tests and retained the existing corrupted-Git-file cleanup failure.
  The Browser panel was unavailable. A localhost preview uses copied T3 Code conversations and
  disposable worktrees; live application data and worktrees were not changed.

## 2026-11-04 - Align cleanup ages and follow isolated subagent ownership

- Reason: The worktree list showed conversation inactivity while settlement-based cleanup used
  another clock. Completed subagents in separate worktrees also failed to inherit parent settlement.
- Upstream baseline remains `cefb544af3`. Cleanup and its age inspection share activity and
  settlement clocks. Dependent worktrees follow genuine parent chains across checkout paths,
  including deleted parents, while independent threads, explicit Active overrides, stricter project
  policies, recent parent activity, and unfinished work retain their protections. Parent state is
  checked again before removal, including settlement-script grace.
- Fork-only cleanup details advertise an additive capability. The list shows elapsed 24-hour
  cleanup age under enabled rules and the lower age when both time rules apply. Rows sort by this
  clock from youngest to oldest, with nonnumeric ages last; unstarted settlement clocks show a dash.
  A scoped stream
  reports checking, deletion, and failures for automatic and explicit UI removals. Tooltips distinguish
  failed eligibility checks from failed deletion; confirmed removals refresh the Git worktree list.
- Upstream integration watchpoint: preserve cross-worktree parent inheritance and shared cleanup
  clocks when merging changes to settlement, deletion, ownership, or cleanup reporting.
- Verification uses disposable repositories for parent chains, pending deletion, independent owners,
  parent reactivation races, file protections, both clocks, deletion progress, failures, and retries.
  Changed-file tests and affected type checks passed, along with formatting, lint,
  unused-code, and React compiler checks. The isolated dev server verified all age modes,
  cross-worktree settlement and parent deletion, retained branches, and protected tracked edits.
  The real client showed cleanup ages and a lock-failure icon with its diagnostic on hover.
  Runtime checks used copied preview data, never the daily-use database.

## 2026-11-04 - Keep cleanup branch records current

- Reason: External Git commands can rename or switch a worktree's branch. Live thread records
  must follow those changes so stale metadata does not indefinitely prevent cleanup.
- Upstream integration uses upstream branch reconciliation and repository protections. A sweep
  that sees a branch change keeps the checkout and updates live records. A later sweep can remove
  it after the usual activity, ownership, file, session, terminal, and project-policy checks.
  Missing or inconsistent owner branches remain protected. Detached checkouts also retain
  upstream's unreferenced-commit and in-progress-operation checks.
- Shared cleanup clocks and parent inheritance remain fork extensions. Regression cases use real
  disposable Git repositories for branch changes, deleted owners, shared worktrees, and invalid
  repositories. No saved record in live userdata is changed during verification.

## 2026-11-05 - Match manual deletion warnings to cleanup protection

- Reason: Bulk deletion warned about untracked files even when Edited tracked files marked the
  same worktree Clean. Git's directory-collapsed status also gave misleading file counts.
- Upstream baseline remains `cefb544af3`. Confirmation uses the same server inspection as the
  Clean/Dirty column, with separate worktree names, paths, and warning icons for protected changes.
  Untracked and ignored files remain explicitly included in the directory deletion notice.
- Deletion rechecks protection and refuses newly protected changes or a changed policy. Git's
  force flag still follows raw working-tree status so policy-clean untracked files can be removed.
- Verification covers untracked and ignored files, policy changes during confirmation, newly
  protected edits, cancellation, and queued confirmation details.

## 2026-11-05 - Integrate upstream through 1a0f605344

- Upstream baseline: `1a0f605344bbb6464742dab7e748daa22f071f6e`, 333 commits after
  `cefb544af3c98224874419198c0359b652ca3c94`. Local merge `6526477850` starts from
  local fork `365509486f`, including newest-side-chat quote reuse. Shared release
  branches remain unchanged. The migration registry and files match upstream exactly.
- Adopt upstream's persisted side-chat permission inheritance. Keep the small client
  extension for pending parent composer changes, selection comments, and quote reuse.
  Retain upstream organization ceilings, fresh-session sends, dictation, branch
  synchronization, provider failure handling, and the new crypto services.
- Extend upstream settlement chains for shared worktrees, side chats, cross-project
  policies, deleted parents, and the shared inspection clocks. Preserve stale and
  detached branch cleanup, file protections, progress, and the Fork management UI.
  Upstream's new race test exposed removal after a child became explicitly Active
  during measurement. Revalidate the inherited chain before removal. Preserve the
  filesystem assertions and use upstream's diagnostic in the existing fork cases.
- Resolve dictation ownership through the versioned citation-source helper, including
  HTML attachment identity. Preserve account exclusions, Postponed, navigation,
  workspace names/colors/grouping, HTML compatibility, and Fork desktop packaging.
  Refresh the measured MCP schema budget without changing model-facing fork text.
- Verification: the required changed-file workflow against the pinned upstream passed
  all 3,030 tests in 149 files and 128 selected React Compiler cases. Formatting,
  lint, unused patches, both unused-code checks, GraphQL, and affected package type
  checks passed. The HTML headless-browser tests ran without their five opt-in skips.
  The previous scanner blocked-repository failure reproduced at baseline and passed
  with upstream's Queue-gated test fix. The corrupt-Git-file cleanup case also passed
  on this host in both baseline and integrated verification.
- The isolated client used copied stopped-thread data and disposable Git worktrees.
  Personal with Luna Low completed main and side-chat turns. Verified inherited Full
  access, selected-text comments and unsent citation drafts, reuse and focus of the
  existing side chat, workspace reuse and real directory rename, color changes,
  Auto classification, saved interface preferences, account inclusion toggles, and
  a 530px settings layout without horizontal overflow. Dirty-worktree confirmation
  identified the tracked edit; cancellation preserved it. Clean removal deleted only
  the disposable checkout and retained its branch.
- Capture limits: retained representative baseline images, with omitted text regions
  labeled invalid. Integrated screenshot capture timed out, so there is no complete
  before/after visual sign-off. Native mobile UI and remote/tunnel connections were
  not exercised. Background command stopping, shared cleanup guards, and HTML sandbox
  behavior have automated coverage. Live userdata and installed apps were unchanged.

## 2026-11-06 - Share sidebar ordering clocks with displayed ages

- Upstream baseline: `1a0f605344`. Return-based inbox sorting could place a thread labeled
  nine hours old above one labeled five minutes old. Workspace cards preserved that mismatch.
- Resolve section clocks into typed presentation records before sorting. The age renderer
  requires that record instead of independently choosing a timestamp from the live shell.
  Preserve upstream return, send, reactivation, settlement, wake, and manual ordering rules.
  Workspace cards retain the resolved member order and occupy their first member's position.
  Existing row hover details explain the displayed clock. Reuse unchanged records so unrelated
  thread updates do not invalidate every row's memoized props.
- Verification: the integrated Chromium regression failed on the original nine-hour label.
  Changed-file checks passed 210 tests in ten files, type checks for seven affected packages,
  formatting, lint, both unused-code checks, and five selected React Compiler cases. Coverage
  includes all section clocks, observed-return snapshots, manual positions, workspace placement
  and member order, and malformed wake times. Native mobile and the installed Electron GUI
  were not exercised for this correction.

## 2026-11-09 - Integrate upstream through ad9e87111f

- Upstream baseline: `1a0f605344bbb6464742dab7e748daa22f071f6e`; target
  `ad9e87111fd9b2f10ec320b4de0a6ad3a092278a` adds 351 commits. Start from fork
  `0b7e5e8e6e94aafde819d551c9cfd281b9ff791c` and merge locally as `aa8addd9c2`.
  Shared `fork`, `main`, and remote branches remain unchanged for candidate review.
- Adopt upstream's complete parent-composer permission, model, and reasoning inheritance
  for side chats. Remove the obsolete fork inheritance entry below. Retain selection
  comments, newest-side-chat reuse, parent draft preservation, and focused-side-chat close.
  Supply current composer settings through the command palette's new callback contract.
- Keep sidebar presentation clocks and grouped member order while using upstream's
  lightweight branch reads and stable callbacks. Combine upstream's early cleanup
  eligibility exit and shorter deletion lease with shared ownership, parent-chain,
  protected-file, progress, and revalidation guards. Keep physical worktree names/colors,
  account usage exclusions, Postponed, navigation, and HTML source/storage compatibility.
- Preserve Fork update-feed priority, Connect defaults, runtime cache isolation, and
  custom worktree names. Adopt upstream's collision-resistant default names and native
  DevTools close action. Update service layers, citation-source narrowing, replay fixtures,
  and measured agent-context budgets for upstream API changes. Fix the changed browser
  fixtures for theme exports, the additional Fork palette action, and the VCS server mock.
- Verification: all 3,159 selected tests in 155 files pass, including 325 Chromium cases
  and all opt-in HTML browser cases. The standalone cleanup suite passes 252 cases.
  Formatting, lint, GraphQL, unused patches/code, 41 affected package type checks,
  131 selected React Compiler cases, and web/server builds pass. All 115 migration
  registry, migration, and associated test files match the pinned upstream byte-for-byte.
- Isolated live checks use copied stopped-thread state and a disposable Git project.
  Personal with Luna Low completes main and side-chat turns. Verify composer inheritance,
  quote/comment cancellation and reuse, parent drafts, side-chat close, Postpone/restore,
  Settle/Undo, F2, scoped/global references, grouping, actual directory rename, workspace
  creation/reuse, manual and Auto colors, rule matching and fallback, protected-file
  cancellation, and clean checkout removal.
  Provider usage inclusion and Fork preferences persist through reload. Light/dark and
  530px settings captures remain readable without document overflow.
- Limits: two Browser-panel snapshots time out; evidence uses the documented T3 headless
  fallback. Baseline Undo and some intermediate captures are missing or invalid and are
  labeled in the external report. Background stopping, cleanup races, and HTML sandbox
  behavior have automated coverage. Native mobile, installed Electron UI, and remote/tunnel
  connections are not exercised. Live userdata and installed apps remain unchanged.

## 2026-11-14 - Integrate upstream through 0200dcf242

- Upstream baseline: `ad9e87111fd9b2f10ec320b4de0a6ad3a092278a`; target
  `0200dcf2423c1b954c9ebca092d112426009c04d` adds 1,437 commits. Start from fork
  `bc9ed9c9b626b29b1ca7cf94ec3337477fb437ae`. Keep shared `fork`, `main`, and remote
  branches unchanged while preparing local candidate `0.1.0-fork.48` for review.
- Adopt upstream's response cards, native side-chat lifecycle, composer inheritance,
  accessible settings navigation, and cheaper sidebar reads. Keep selection comments,
  newest saved side-chat reuse, parent drafts, workspace grouping and physical names/colors,
  Postpone, account usage exclusions, and Fork options as narrow extensions.
- Combine upstream cleanup path and file protections with shared ownership, inherited policy,
  deleted-project ancestry, inspection, progress, and final revalidation. Keep upstream's
  default worktree naming and errors alongside explicit fork names. Pass project policy to
  workspace color generation. Preserve HTML storage and citation source compatibility.
- Derive citation URL bounds from the supported title and attachment limits. Preserve the
  upstream Codex pre-notification callback and use a separate completion callback for late
  handles. Adapt keyboard tests to asynchronous menu focus. Use durable fsync on macOS:
  Git 2.56 batch mode redirects large-file packs and breaks private checkpoint publication.
  The four checkpoint failures also reproduce with the pinned upstream implementation.
- Verification uses the 166 changed-file test selection, focused fork regressions, affected
  type checks, lint, formatting, unused-code checks, GraphQL checks, React Compiler coverage,
  and web/server builds. The combined test step exceeded its 900-second limit; package-level
  runs retain the exact results. The invalid UTF-8 filename cleanup case is Linux-only.
  Upstream migration files and their registry remain byte-identical to the pinned target.
- Isolated live checks use copied stopped-thread state and a disposable Git project. Personal
  with Luna Low completes main and native side-chat turns. Verify quote comments, saved
  side-chat reuse, parent drafts, close, Postpone/restore, scoped/global references, actual
  directory rename, removal cancellation and confirmation, and settings persistence.
  Light/dark and 530px settings captures show no document overflow.
- Limits: no native mobile, installed Electron GUI, remote/relay/tunnel pass, new live Auto
  color evaluation, full HTML preview storage flow, or real background-command stop. Those
  service protections have focused automated coverage. Automatic cleanup stays disabled in
  the isolated environment. Local packaging and its fresh-state smoke record accompany the
  candidate. Nothing is installed, pushed, tagged, or published.

## 2026-11-14 - Brand the fork desktop app as H3 Code

- Upstream baseline: `0200dcf2423c1b954c9ebca092d112426009c04d`.
- Fork desktop versions display `H3 Code` in the installed product, native application name,
  About panel, windows, and injected client branding. Keep the `Fork` stage for existing
  settings and update behaviour. Bundle identifiers, T3 home, protocols, CLI, MCP, and
  T3 Connect remain unchanged.
- Add the approved, horizontally centred H3 mark under `assets/fork`. SVG sources and
  `icons:export:fork` generate the desktop, bundled favicon, and splash assets without
  Icon Composer. Both letters share the same metallic gradient on macOS. Upstream
  icons, sidebar preferences, and native mobile builds remain unchanged.
- Verification: 85 focused desktop identity, web branding, packaging, and asset-copy tests
  passed. Desktop and scripts type checks and targeted lint passed. Generated icons were
  inspected visually. No packaged app was built or installed, and nothing was published.

## 2026-11-15 - Hide the stage pill with Fork artwork

- Upstream baseline: `0200dcf2423c1b954c9ebca092d112426009c04d`.
- Fork artwork no longer adds a stage pill beside the H3 branding. The explicit pill
  mode still shows the environment label. Web and desktop share this header; native
  mobile is unchanged.

## 2026-11-15 - Put sidebar shelves on tinted trays

- Upstream baseline: `0200dcf2423c1b954c9ebca092d112426009c04d`.
- With Fork UI Changes on, Working, Postponed, Snoozed, and Settled sit on full-width
  trays that touch, with upper corners that match the thread selection radius.
  The tint continues through the footer to the bottom of the window.
  A soft upward shadow and a 1px top highlight keep the first tray raised above Active.
  Later shelves and the footer join flush without separator lines or another shadow.
  Active and pinned rows stay on the plain sidebar, with the gap above the trays preserved.
  The trays replace the shelf header lines. You can tell a shelf row from an Active row
  even when its header has scrolled away.
  Only the top edge fades while scrolling; the lower edge stays opaque where the trays
  meet the footer.
- The tray mixes the sidebar text color into the sidebar color: 5% in light and 7% in dark.
  The mix happens on each row, so custom theme sidebars apply. Mix in sRGB, because OKLab
  leaves a near-black tray on the black default dark sidebar. The tray adds no hue, so it
  does not compete with the worktree pills.
- The list stays flat for drag and drop, so each row paints its own part of the tray.
  The fill covers the list gap and workspace-card margins so no sidebar-colored seams show.
  `sidebarShelfTrayEdges` gives each row its edge. A dragged row does not paint the tray.
  Web and desktop share this UI. Native mobile is unchanged.
- Verification: light and dark captures from an isolated dev server verified the tint
  and raised top edge. The upper corner radius and removed section/footer dividers
  match the approved live theme previews.

## 2026-11-15 - Integrate upstream through f5d86e31e8

- Upstream baseline: `0200dcf2423c1b954c9ebca092d112426009c04d`; target
  `f5d86e31e82ff5db595426c06598493a6d587f2b` adds 593 commits. Start from fork
  `8104011e8013166eb58f895edaffedb7ab75b07b`, including the unpushed shelf styling.
  Prepare the integration separately; shared release branches remain unchanged for review.
- Adopt Node 26.13.1, upstream migrations, atomic initial-message launches, base-ref fallback,
  worktree cancellation cleanup, submodule protections, repository ownership, checkpoint-ref
  pruning, native side-chat routing, sent-message citations, and sidebar rendering fixes.
- Keep physical worktree names/colors and shared cleanup policy. A saved branch name remains
  insufficient to block physical checkout cleanup. Keep the branchless running-thread guard,
  and test cleanup after an idle checkout changes its branch.
- Keep selected-text comments, newest saved side-chat reuse, parent drafts, Postpone, workspace
  grouping and presentation clocks, shelf trays, H3 identity, account usage exclusions, HTML
  compatibility, Fork update-feed precedence, Connect defaults, and independent runtime caches.
- The new implicit default-home usage scan must not reintroduce an excluded account's history.
  Resolve explicit account directories first; permit a shared directory when an included account
  still owns it. Keep historical default-home usage when every account moves elsewhere.
  The default-home Codex and Claude cases failed before this adaptation.
- Baseline: 2,575 focused assertions passed in 101 files. A browser-enabled HTML rerun
  passed 17 assertions; the Linux-only invalid-UTF-8 filename case remained skipped on macOS.
  The current live-state copy was too new for the baseline decoder. Use the preserved prior
  stopped-thread snapshot, then apply normal migrations; do not edit migration history.
- Verification: formatting, lint, unused-code checks, affected package type checks, and web/server
  builds passed. The evidence bundle records exact final test output and packaging results.
  Live checks cover Fork switches/reload, light/dark/narrow layouts, Replay, Postpone/restore,
  references, rename cancellation, physical directory rename, and Personal Luna Low main/side turns.
  Selection comments keep the parent draft and reuse the newest saved side chat.
- The changed-file batch selects 172 test files. Its two fixture failures are resolved: independent
  launch mocks use separate directories and branch names; the custom-keybinding case refreshes
  its surviving config subscription with setup local to that case. Follow-up runs pass all 80
  launch cases and all 13 ChatView browser cases. The shortcut failure also reproduces on pinned
  upstream. All 134 selected React Compiler checks and six real Auto-color evaluations pass.
- A real Personal Luna Low background exec session remains tracked after the reply. The UI's
  background Stop removes the banner and the captured process exits. Native mobile cannot be
  exercised in this session because Device hub and Agent device access are disabled.
- Local candidate `0.1.0-fork.54` (arm64) is built from
  `64dad8f4dd9d4865c8d7f8fbf0bef82a0881a9f6`. Both DMG/ZIP bundle signatures, identifiers,
  exact app/server/client versions, embedded commit, architecture, and update-feed isolation pass.
  The packaged server/client pass with fresh state. The extracted app starts with an isolated
  Electron profile; native About, Fork controls, Connect availability, and the local mock update
  feed pass. The app is quit and its signature remains valid. This verification note changes no
  shipped code; installation still needs the maintainer's sign-off.
- Limits: no native mobile, remote/tunnel, or full in-app HTML storage pass.
  Browser-enabled HTML tests cover storage, compression, and sandbox behavior. Leaving a worktree
  rename page before Save finishes can interrupt metadata updates after the directory moves;
  this client workflow is unchanged from the fork baseline. Wait for Save to finish.
  Keep release branches unchanged until the maintainer accepts the local candidate.

## 2026-11-21 - Integrate upstream task folders

- Upstream baseline `f5d86e31e82f`, target `dd941b9c3b58`, fork source `89090e81aecd`.
  The local integration branch contains the reviewed 990 upstream commits. Shared release
  branches stay unchanged until the installable candidate is accepted.
- Use upstream's shared task-folder root, relative repository paths, common branch, leases,
  registry, setup order, and stable automatic folder allocation. A chosen name names both
  the folder and the common branch in every selected repository. Explicit collisions fail;
  empty names retain upstream generation. No upstream migration or registry entry is changed.
- Keep H3 name/color controls and the Previous worktree submenu within upstream eligibility.
  Existing-thread selection validates plain task folders against the registry and current
  common branch. Physical root rename repairs all Git registrations and updates saved thread
  paths together, with rollback. Labels and color binding use the containing root when the
  project itself is nested inside it. Manual directory rename preserves branch names.
- Adopt upstream side-thread panels and parent-composer settings. Keep quote comments,
  newest-side-chat draft reuse, parent drafts, and shortcuts as extensions. Selection callbacks
  use upstream's stable-callback pattern so old thread structures can be collected.
- Keep upstream issue badges interactive in grouped rows. Restore search clearing when a
  project switch changes the sidebar scope. Background commands block workspace edits in the
  UI as well as on the server; Stop still reaches the provider's command.
- Keep shared cleanup clocks, family inheritance, measurements, and progress on upstream's
  branch reconciliation and repository protections. Task-folder status inspects every checkout
  and measurements cover the shared root. Large Git test fixtures write packed refs directly
  while retaining their original large-output and mutation assertions.
- Focused workspace, chat, usage, HTML, sidebar, and packaging regressions were adapted to the
  current APIs. Before/after client checks use isolated state and disposable repositories.
  Native mobile verification is unavailable because Device agent access is disabled. Remote
  relay/tunnel operation is not established by these local checks. Exact test output and
  candidate verification accompany the local review build.

## 2026-11-23 - Route side-chat selections to the parent composer

- Upstream baseline: `dd941b9c3b58`.
- A side chat offers **Ask in parent** to add a selected quote to the parent thread's
  draft. The action uses the side chat's saved parent and preserves the existing
  draft text. A side chat opened in the main view returns to its parent.
- Scope: Web and desktop selection controls for assistant responses and HTML
  previews. **Cite** uses the current chat's composer, and **Ask in new thread**
  opens a regular thread draft from either view.
- Verification: Focused toolbar, HTML citation, and side-chat tests plus a web
  typecheck. An isolated dev session verified the composer destinations and retained
  citation sources.

## 2026-11-26 - Disable upstream product analytics and relay tracing

- Upstream baseline: `dd941b9c3b58`; checkout before this change: `3924bfef83`.
- Replace the analytics service and shared relay exporter with no-op implementations.
  Product usage and account identity events cannot leave through analytics, and relay
  traces cannot leave from server, desktop, web, or mobile builds, even with configured
  credentials or telemetry enable variables. No new controls are added.
- Keep service contracts to reduce downstream changes at callers. Mobile crash reports,
  host activity publishing, and user-configured diagnostic exports retain their settings.
- Verification: Changed-file checks passed formatting, lint, unused-code checks, generated
  GraphQL checks, and 23 tests across seven files. The affected-package type check failed
  with existing `schemaClassMissingBrand` diagnostics outside these changes.

## 2026-11-27 - Open multiple desktop windows

- Upstream baseline: `dd941b9c3b58`; checkout before this change: `c24b98d76d`.
- Add **File → New Window** with Command/Ctrl+N. App windows share the running
  environment; native requests use their sending window and menu actions use the
  focused app window. Preview pages and login popups cannot gain app privileges.
- Keep one native host for environment browser tabs. Other windows use the existing
  stream, and the oldest remaining window takes over when the host closes. Give
  desktop preview tabs a renderer-specific identity and clean up only the closed
  window's previews. Flush bounds for every remaining window on quit.
- Verification: focused window, IPC, and preview tests pass. The desktop and web
  type checks, desktop bundle build, and locale catalog check pass. An isolated
  native Electron run opened two windows from the menu, checked shared server
  authentication and separate previews, closed the browser host, and reloaded the
  remaining window. Screenshots and the runtime transcript remain outside source.
  Changed-file checks pass except for the existing analytics `effectFnOpportunity`
  diagnostic in `apps/server/src/telemetry/AnalyticsService.ts:28`. App zoom remains
  shared through Chromium, as for browser tabs on the same origin.

## 2026-11-27 - Integrate upstream workflow and client updates

- Upstream baseline `dd941b9c3b58`, target `09418562d601`, fork source `48eced50fa0b`.
  Preserve upstream migration sources and registry byte-for-byte. Shared release branches
  remain unchanged until the local candidate is accepted.
- Keep physical worktree names, colors, grouping, directory rename, family cleanup policies,
  account usage exclusions, Postponed, quote comments and parent destinations, keyboard actions,
  multiple desktop windows, and Fork packaging. Extend upstream's live checkout cache with
  detached checkout metadata. Keep branch occupancy stamps separate from physical checkout
  stamps so detached checkouts do not change the branch picker's meaning.
- Adopt upstream's shared sidebar hover cards, triage permissions, settings navigation,
  immediate draft creation and deferred workspace defaults, layout-command permissions,
  cleanup protections, native paste handling, and desktop header cleanup. Keep explicit branch
  choices during task-folder setup. Remove the obsolete delayed-draft race guard.
- Adapt visualization links and copying to upstream's Words renderer. Code examples and
  existing links remain literal; displayed links retain original source positions. Keep
  analytics and relay tracing disabled, including anonymous feedback delivery. Feedback reports
  remain local. Upstream's random installation identity and safe trace filtering are retained.
- Verification uses copied stopped-thread state and a disposable Git project, with automatic
  cleanup Off. All affected package typechecks, lint, formatting, unused-code checks, and locale
  checks pass. Focused regressions cover worktree policies, task-folder cancellation, shortcut
  routing, telemetry suppression, and Markdown copying. The broad changed-file batch needs more
  than its default 15-minute command budget; per-test limits are unchanged.
- The selected 196-file run passed 5,074 tests and exposed two stale checks. Record the actual
  62,600-byte tool list without changing model-facing text. Relay-export tests enforce the fork's
  hard-off policy, while the existing tracer test retains private-address and log filtering
  assertions. Both corrected files pass their seven tests. Repeat checks for these final changes.
- Live checks cover directory rename without a branch rename, grouped rows, Postpone and
  Settle/Undo restoration, saved quote comments, Ask in parent with an existing draft, light/dark
  settings, narrow chat, streaming measurements, and account exclusions in Cost and Tokens.
  Personal Luna at low effort completes a turn, and Stop terminates a real background command
  after its reply. Original captures and transcripts stay outside source. Some baseline UI
  captures are missing or partial and are labeled in the comparison. Native mobile and
  remote/tunnel operation require separate verification; the optional iOS math asset download
  was unavailable from GitHub's asset host.

## 2026-11-29 - Integrate upstream thread rows and indefinite snooze

- Upstream baseline `09418562d601`, target `92ef2e3774a5` (591 commits), fork source
  `0ecaee634e58`. Upstream migrations and registry match the target byte-for-byte; shared
  release branches stay unchanged until the local candidate is accepted.
- Remove the Postponed section (added 2026-10-06) in favor of upstream's Snooze → Indefinitely.
  The down-arrow hover action ("Snooze indefinitely"), the workspace header action, and the
  single/bulk **Postpone** menu items snooze until woken, so threads wait in Snoozed and wake on
  upstream's rules. The local store, Postponed shelf and tray, composer notice, auto-restore,
  Un-postpone actions, and Undo special cases are removed. Existing local postponement records are
  ignored; those threads return to Active.
- Rebuild workspace cards (added 2026-10-17) on upstream's customizable thread rows. A workspace
  card is upstream's card layout split in three. Items every member shares (project icon and name,
  worktree name, environment, branch) render once on the card's top and bottom lines; every other
  item (title, status/time, terminals, subagents, PR, issues, provider) renders on each thread's own
  line. The worktree pill becomes the `worktree` row item, placed after the project name by default;
  mobile hides it like terminals. A saved layout that never mentions a new item places it after the
  item it directly follows by default, ahead of a trailing time. Slim Snoozed/Settled rows prefix
  the title with the pill when the layout shows it. The layout editor's preview groups sample
  threads the same way. The fork's default layout ends a card with the branch and hides the
  environment.
- Grouping rules are unchanged: threads with the same environment, physical project, and workspace
  group inside each section except Settled; threads stay direct list children; right-clicking the
  top or bottom line selects the card's threads and opens the bulk menu. Hovering the top line
  offers Postpone (Active only), Snooze ("Snooze group"), and Settle for the whole card; hovering a
  thread line swaps its metadata for that thread's actions, including Wake in Snoozed.
- New Fork options: **Full cards in Snoozed** (on by default) groups Snoozed threads like Active;
  off shows compact rows like Settled. **Show ∞ on postponed threads** (off by default) controls
  whether an indefinite snooze shows a wake mark; off shows nothing.
- Keep shelf trays for Working, Snoozed, and Settled: upstream theme CSS can only target `data-`
  hooks, and upstream exposes none for shelf rows.
- Account usage exclusions now compose with upstream's usage access: only enabled, allowed
  accounts are read, and a configured default instance is no longer rescanned from the default
  home. Keep worktree cleanup progress over upstream's terminal metadata and scratch cleanup.
- Verification: baseline focused suites passed 338 tests. After the merge, focused sidebar,
  grouping, postpone, menu, layout, usage, cleanup, and ChatView suites pass, and the
  changed-file check passes format, lint, unused code, typecheck, React Compiler, and 5221 tests.
  Live checks on copied stopped threads and a disposable repository cover single, grouped,
  mixed-section, snoozed, and settled cards; Postpone (row, card, menus) and ⌘Z Undo; Wake; hiding
  the Worktree name item; grouping off/on; both Snoozed modes and the ∞ option; directory rename;
  light/dark; and a 256px sidebar. Local DMG `0.1.0-fork.65` passed signature and packaged-server
  checks. Limits: new strings stay English like other fork copy; native mobile, remote/tunnel,
  and real-provider turns were not exercised.
