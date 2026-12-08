# Fork journal

This journal has two parts:

1. **Feature registry.** One section for each fork feature that exists today: what it does, why the
   fork needs it, and what to protect during an upstream merge. This is the current state, not a
   history.
2. **Merge log.** One line for each upstream integration, oldest first. It shows how the fork got
   to its current state and which fork features upstream replaced.

How to keep it correct:

- When you add or change a fork feature, edit its registry section in place. Add a section for a new
  feature.
- When the fork removes a feature, or upstream replaces it, delete its section. If upstream replaced
  it, record that in the merge log line. Git keeps the old text.
- After each upstream integration, add one line at the bottom of the merge log.
- Do not put test counts, screenshots, or verification notes here. Put them in commit messages and
  keep evidence outside the repository.
- Fork policies (branches, migrations, live-test provider, releases) are in
  [fork guidelines](fork-guidelines.md) and [making fork releases](making-fork-releases.md). Do not
  copy them here.

Section template:

```markdown
### Short feature name

- What: The behavior that differs from upstream, and where (web, desktop, mobile, server).
- Why: The problem it solves.
- Merge notes: Upstream seams, traps, and constraints to keep. Omit when there are none.
```

## Feature registry

### Identity, packaging, and releases

#### H3 Code desktop identity

- What: Desktop versions ending in `-fork` or `-fork.<N>` package as **H3 Code** with bundle
  identifier `com.htylim.t3code.fork`. The product name, native app name, About panel, windows,
  and injected client branding say H3 Code. The `Fork` stage stays for settings and update
  behavior. `icons:export:fork` generates the desktop icon, favicon, and splash from the SVG sources
  in `assets/fork`. Bundle identifier, T3 home (`~/.t3/userdata`), protocols, CLI, MCP, and
  T3 Connect stay the same as upstream.
- Why: Install the fork beside T3 Code and make the active app easy to identify.
- Merge notes: Fork artifacts never use upstream's or preview update feeds. Use upstream's generated
  icon and DMG background staging; do not restore the old checked-in `icon.icns`.

#### Fork header artwork and H3 wordmark

- What: Fork builds use the Forge environment artwork by default in upstream's artwork chooser. With
  artwork shown, no stage pill appears; the explicit pill mode still shows the label. Settings →
  Fork → **Use H3 wordmark** (device-local, on by default) shows H3 instead of T3 in the sidebar.
- Why: Give the fork its own look without replacing upstream's stage artwork system.

#### T3 Connect in fork artifacts

- What: Fork desktop packaging reads `.env.example` as the lowest-precedence source for public
  T3 Connect build configuration.
- Why: Disposable release worktrees have no ignored `.env` file, so fork artifacts silently shipped
  without T3 Connect. Ordinary upstream-identity builds and unconfigured clones stay cloud-disabled.

#### Local macOS signing

- What: Local macOS packaging ad-hoc signs the complete bundle, disables hardened runtime for that
  mode, and skips notarization. Packaging runs a strict, recursive signature check before it copies
  artifacts. Developer ID builds keep their signing hook.
- Why: Electron-builder skips signing when no identity is set, and macOS then reports the app as
  damaged.

#### Fork release channel

- What: Stable releases build from a local `main` snapshot with `-fork.N` versions and `fork-v`
  tags. macOS fork builds check a fork-owned manifest on the Latest GitHub Release and open the
  exact DMG in the browser for manual install. A loopback fixture rehearses updates with an isolated
  test home. Prepared server bytecode seeds independent runtime cache files.
- Why: The fork has no notarized auto-update path. Runtime writes must never change a signed bundle
  after install.
- Merge notes: Procedure is in [making fork releases](making-fork-releases.md). Keep the fork
  update-feed precedence over pending provider updates in the sidebar.

#### Analytics and relay tracing disabled

- What: The analytics service and the shared relay exporter are no-op implementations. Product
  events, account identity, anonymous feedback delivery, and relay traces never leave server,
  desktop, web, or mobile builds, even with credentials or enable variables. Feedback reports stay
  local.
- Why: Keep product usage and account data on the maintainer's machines.
- Merge notes: Keep upstream's service contracts so callers merge cleanly. Mobile crash reports,
  host activity publishing, and user-configured diagnostic exports keep their settings. Relay-export
  tests enforce the hard-off policy.

#### Multiple desktop windows

- What: **File → New Window** (Cmd/Ctrl+N) opens another app window on the running environment.
  Native requests use their sending window; menu actions use the focused window. One window hosts
  the environment's native browser tabs, and the oldest remaining window takes over when it closes.
  Preview tabs have a per-window identity.
- Why: Work in two threads side by side.
- Merge notes: Preview pages and login popups must never gain app privileges. Close only the closed
  window's previews, and flush bounds for every window on quit.

### Sidebar

#### Workspace cards

- What: Inside each section except Settled, threads with the same environment, physical project,
  and workspace share one card. The card is upstream's customizable thread row split in three:
  shared items (project icon and name, worktree name, environment, branch) render once on the
  card's top and bottom lines, and all other items render on each thread's own line. The worktree
  pill is the `worktree` row item in the Sidebar thread rows editor; mobile hides it. Single threads
  keep upstream's card. Hovering the top line offers Postpone (Active only), **Snooze group**, and
  Settle for the whole card; right-clicking the top or bottom line selects the card's threads and
  opens the bulk menu. Settings → Fork → **Group threads by workspace** (device-local, on by
  default) turns grouping off. Web and desktop only.
- Why: Show which threads share a checkout and manage them as one group without merging thread
  state.
- Merge notes: Grouping is presentation only. Threads stay direct list children, so selection, drag,
  file drops, rename, and per-thread actions use upstream's handlers. The first member draws the
  top line and the last member draws the bottom line. The fork's default row layout ends the card
  with the branch and hides the environment. A saved layout that never mentions a new item places
  it after the item it follows by default, ahead of a trailing time. The layout editor preview
  groups sample threads the same way.

#### Postpone

- What: Postpone is a one-click form of upstream's Snooze → Indefinitely. It is on the ↓ hover
  button ("Snooze indefinitely"), the workspace card header, and the single and bulk thread menus.
  Settings → Fork → **Full cards in Snoozed** (on by default) shows Snoozed threads as grouped
  workspace cards; off shows compact rows like Settled. **Show ∞ on postponed threads** (off by
  default) controls whether an indefinite snooze shows a wake mark.
- Why: Park a thread without choosing a wake time or marking it finished.
- Merge notes: Upstream owns snooze storage and wake rules (approvals, questions, errors, and new
  messages wake the thread). The fork adds only the actions and the two display options.

#### Shelf trays and Fork UI Changes

- What: Settings → Fork → **Fork UI Changes** (device-local, on by default) gates small interface
  changes. When on, Working, Snoozed, and Settled sit on full-width tinted trays that continue
  through the footer, and shelf headers show horizontal lines.
- Why: Tell a shelf row from an Active row even when its header has scrolled away.
- Merge notes: Upstream theme CSS can only target `data-` attributes and exposes none for shelf
  rows, so the trays stay fork CSS. The list stays flat for drag and drop, so each row paints its
  own part of the tray. Mix the tint in sRGB; OKLab gives a near-black tray on the default dark
  sidebar.

#### Sidebar row details

- What: Settled and search-result project icons stay in full color. Displayed ages use the same
  clock that orders each section, so a nine-hour-old thread never sorts above a five-minute-old
  one. Snoozed rows show the wake time, when there is one, beside the Active age, and sort by wake
  time, then by that age (newest first). Workspace cards keep their members' resolved order and
  take their first member's position.
- Why: Keep projects recognizable and make the order match the labels.
- Merge notes: Upstream's shared thread-list partition decides section membership. The fork then
  re-sorts each section by the same recency it displays, so upstream's wake-time-only Snoozed
  order does not apply on web.

#### Hover sidebar reveal

- What: Holding the pointer at the left window edge shows the collapsed sidebar as a temporary
  overlay. Leaving closes it after a short delay; Escape dismisses it. The main view keeps its width.
- Why: Reach thread navigation without giving up horizontal space.
- Merge notes: Upstream's collapsed sidebar wrapper is inert. Clear the inert state while the
  overlay is open, or no click inside it works.

#### Per-thread notifications

- What: With Settings → Notifications → Thread notifications set to **Off**, the thread menu offers
  **Notify me** to turn on system notifications with sound for that thread only. Choices stay on
  the device. Web and desktop only.
- Why: Get alerts for the few threads that matter without notifications for every thread.

#### Reveal in Finder from the thread menu

- What: The sidebar thread menu offers **Reveal in Finder** (File Explorer or Files on other hosts)
  above Copy. It opens the thread's worktree, or the project folder, in the host's file manager.
  It shows only when the thread's server runs on this machine. Web and desktop only.
- Why: Reach a thread's folder without opening the thread first.
- Merge notes: It uses upstream's server open-in-editor command, not the desktop-only reveal call,
  so locally hosted web works too.

#### Project filter and switching

- What: **Project: Switch** (no default shortcut) opens a project picker, opens that project's
  new-chat draft, and scopes the sidebar to it. **Project: Show All Projects** (Shift+Esc outside
  terminal and preview focus) clears only the filter. The sidebar's new-chat button creates in the
  filtered project, or opens the picker for **All projects**. **Chat: New** from a filtered sidebar
  moves the filter to the chosen project.
- Why: Move between projects from the keyboard without hiding the active chat.
- Merge notes: The Tiptap composer must handle Escape before ProseMirror suppresses it, and
  Shift+Esc must ignore closed popups that stay in the DOM. Open menus and dialogs keep Escape
  priority.

### Worktrees

#### H3 workspace picker

- What: The composer and details panel use a fork workspace menu that lists local worktrees with
  busy and dirty status, including detached checkouts. Row menus rename the directory, copy the
  path, reveal it on desktop, and remove it with confirmation. Settings → Fork → **Enable H3
  Workspace picker** (device-local, on by default) switches back to upstream's picker.
- Why: Reuse and manage existing worktrees without leaving the composer.
- Merge notes: Keep the picker a separate component on upstream's Git commands, permissions, and
  metadata updates. Busy status ignores idle and finished subagents; unsettled conversations and
  queued turns still reserve their worktree. Keep detached checkout metadata in upstream's live
  checkout cache, and keep branch occupancy separate from physical checkout state.

#### Named and colored worktrees

- What: The New worktree row accepts an optional directory name and a color. A chosen name names
  both the folder and the common Git branch in every selected repository; an empty name keeps
  upstream's automatic naming. Assigned worktrees show a colored pill in the sidebar, breadcrumb,
  details panel, and tooltips. Clicking a pill renames the directory and color for all threads in
  that checkout; its menu offers **Change worktree** to move one idle thread to another checkout.
  Threads in the project root show **Local checkout**.
- Why: A chosen name must exist before checkout and setup scripts run, and colors make workspaces
  easy to tell apart.
- Merge notes: Preserve the optional `directoryName` in contracts, client launch forwarding, and
  `ThreadLaunchService`. Task folders keep upstream's shared root, relative paths, common branch,
  leases, and registry; root rename repairs all Git registrations and saved thread paths together,
  with rollback. Explicit name collisions fail without suffixes. Colors and choices live in
  `namedWorktreeStore` (local storage), never in the database. Existing-thread moves keep one
  metadata update for branch and path, so the branch stays correct; its optional idle guard reuses
  upstream's workspace-move check (unfinished work or a pending checkpoint). Upstream's thread
  workspace move clears the branch, so the fork does not use it for checkout changes. Web seams:
  `BranchToolbar`, `WorkspaceMenu`, and the first-send bootstrap in `ChatView`.

#### Automatic workspace colors

- What: Settings → Fork sets a default and fallback workspace color, Random, or Auto. Auto rules
  classify the first prompt and project context with the title-generation model. Settings accept
  custom hex colors.
- Why: Identify workspaces by purpose without picking a color every time.

#### Worktree management and cleanup

- What: Settings → **Fork - Worktrees** lists checkouts by project with Git status, thread
  settlement, cleanup age, and streamed size estimates, and removes selected worktrees after one
  confirmation. Automatic cleanup also applies to worktrees shared by several threads, follows
  parent chains across worktrees (including deleted parents), and keeps thread records current
  when an external Git command switches a branch.
- Why: Reclaim disk space safely and keep cleanup consistent with what the list shows.
- Merge notes: Fork RPCs use `fork.worktrees.*` with an additive capability; see
  [Worktree RPC compatibility](fork-guidelines.md#worktree-rpc-compatibility). When upstream changes
  settlement, deletion, ownership, or cleanup reporting, keep cross-worktree parent inheritance,
  shared activity and settlement clocks, the strictest project policy, and revalidation of the
  whole chain right before removal. A saved branch name alone must not block physical cleanup.
  Measurements stay in memory; nothing is persisted.

### Chat and composer

#### Keyboard actions

- What: **Thread: Rename** (F2), **Settle and new** (Cmd/Ctrl+W when no terminal or right panel is
  open), previous/next/first/last prompt navigation (no default shortcuts), **Chat: New Local
  (Continue Workspace)** (no default shortcut), and **Chat: Start Side Chat** (Mod+T, command ID
  `chat.newSide`). All appear in Settings → Keybindings and the command palette.
- Why: Common thread actions without the mouse.
- Merge notes: Cmd+W closes terminals and right-panel tabs first (upstream behavior), then settles.
  Prompt navigation moves by prompt index through the minimap's selection, not by scroll pixels.
  Keep the `chat.newSide` ID so saved bindings stay valid.

#### Scoped thread references

- What: In the composer, `%` searches the current project's threads and `%%` searches all projects
  in the environment. Both exclude subagent threads. Embedded percentages such as `100%` do not
  open the picker.
- Why: Reference another thread quickly with a narrow scope.
- Merge notes: Selection uses upstream's context records, the same path as `@` results.

#### Selected-text actions

- What: The selection toolbar beside **Cite** offers **Ask in new thread** (a draft with the quote
  and source-thread reference), **Ask in side chat** (comment first, then an unsent draft in the
  newest saved side chat, keeping the parent draft), and, inside a side chat, **Ask in parent**.
  The same actions work on rendered HTML previews.
- Why: Ask about a specific passage without losing its source.
- Merge notes: Upstream owns side chats. These are thin extensions on its citation toolbar; use
  upstream's stable-callback pattern for selection handlers.

#### HTML previews and citations

- What: Headless HTML preview and published HTML assets share one sandbox policy. Previews, visual
  replies, and saved HTML attachments get a page-local in-memory `localStorage`. Users can cite
  passages in rendered HTML; v2 citations identify an assistant message or an HTML attachment, and
  saved v1 links still read.
- Why: Generated pages that read storage at startup rendered blank in the opaque-origin frame.
- Merge notes: Inject at serve time; downloads keep the original bytes. The iframe keeps its opaque
  origin. Provider input expands citations into quotes, comments, and source metadata without the
  whole document.

#### Codex visualization links

- What: Codex's private `visualize` markers render as file links to the generated HTML, and copy as
  Markdown links. Malformed markers and examples in code stay literal.
- Why: Responses showed raw markers and JSON instead of a link.
- Merge notes: Built on upstream's Words renderer; displayed links keep their original source
  positions.

#### Stop for late Codex commands

- What: The Codex adapter records terminal handles from terminal-interaction notifications, also
  after a turn settles, so Stop sends a real termination request.
- Why: Commands started without a handle were marked stopped but kept running.
- Merge notes: Upstream owns `thread.stop`. Keep upstream's pre-notification callback and use a
  separate completion callback for late handles.

### Usage

#### Account usage exclusion

- What: Claude and Codex provider settings can exclude one account's history from Cost and Tokens.
  Limits and the ability to run agents do not change. The preference is
  `forkUsageDashboardIncluded: false` in the provider instance config in `settings.json`.
- Why: Keep a work account out of personal cost totals.
- Merge notes: Filter raw instance config before upstream's schema decoding. This composes with
  upstream's usage access: only enabled, allowed accounts are read. The implicit default-home scan
  must not bring back an excluded account's history, but an included account that shares the
  directory still counts.

### Providers

#### Claude session cron jobs keep the process alive

- What: A job that Claude's `CronCreate` schedules keeps the Claude CLI process from idle release,
  the same way a pending `ScheduleWakeup` does. A recurring job holds the process until
  `CronDelete` removes it or the process exits. A one-shot job holds it until shortly after its
  run time. Jobs do not show in the Waiting roster. A model or setting change that must restart
  the process is refused with a message while a job can still fire, unlike for a wakeup.
- Why: Session cron jobs live only in the CLI process. T3 released an idle Claude process after
  about 2 minutes, so a job that ran every 10 minutes died after its first run, with no message.
  A restart for a model change ended jobs the same way. A recurring job can live for days, so
  the refusal does not follow upstream's choice to let a wakeup (at most an hour) be lost.
- Merge notes: The tracking is in `ClaudeAdapterV2.ts`, beside the `ScheduleWakeup` tracking. It
  hooks into the live message loop, the process reset, the stale-process check, and
  `hasPendingBackgroundWork`. The idle pin limit in `ProviderSessionManager.ts` still bounds a
  silent session.

#### Claude agent threads (`/agent <name>`)

- What: In a Claude thread, `/agent <name> [prompt]` starts a new thread in the same project and
  checkout folder, with no inherited conversation. Its Claude session runs as that agent, like
  `claude --agent <name>`. The agent sets the model, effort and instructions, so T3 sends none,
  and the thread refuses a later model or provider change. The thread payload stores
  `providerAgentName`; there is no migration. Web, mobile and mobile-nitro offer the command;
  web shows an agent badge and a locked model picker. The MCP launch tool takes
  `providerAgentName` too, only in its own environment: it refuses to forward one to a linked
  environment, which could be an older server that drops it. Its description changed without an
  eval run (no API key); it says to use the field only when the user asks.
- Why: Run a project agent with its own hooks (for example a security watcher) from T3.
- Merge notes: Clients offer the command only when the server advertises
  `capabilities.fork.providerAgents`, because an older server would silently drop the name.
  Before Claude starts, `ClaudeProviderAgent.ts` refuses the turn when the agent's folder (the
  main checkout, for a worktree, passed as `projectConfigRoot`) is not trusted in the provider's
  `.claude.json`: Claude skips an agent's frontmatter hooks there without an error, and its
  control requests do not show it. The check accepts only the exact folder. If upstream adds
  provider agents, keep the trust refusal.

#### OpenCode reloads when a plugin model is missing

- What: Before an OpenCode turn starts, if the directory's model catalog does not list the selected
  model, T3 reads the catalog again every 500 ms for about 3 seconds. If the model is still
  missing, the catalog lists other models, the server is T3's own, and no other OpenCode thread
  has a running turn or background work, T3 asks OpenCode to reload its locations. It then waits
  up to 5 seconds for the model to appear. The logic is in
  `packages/provider-opencode/src/server/v2/missingModelRecovery.ts`.
- Why: Some OpenCode plugins discover their models once, when OpenCode starts a location.
  ShipHero's LiteLLM plugin times out after 1.5 seconds. A cold OpenCode server often takes longer
  than that, and the location then lacks the plugin's models until the server stops. Turns and
  delegates then fail with `Model unavailable`. In a warm process, a reload runs the plugin
  again and discovery is fast. A cold location lists an empty or partial catalog until its
  plugins end discovery, so the first turn on a cold server must wait for discovery before it
  decides to reload. A reload during discovery reuses the slow request and fails too.
- Merge notes: `adapter.ts` has two seams: the recovery is built after the first `readModels`, and
  `startTurn` calls it before `listedModelRef`. OpenCode's reload restarts every location on the
  server, so keep the idle guard and skip external servers, because T3 cannot see their other
  clients. Upstream's strict replay tests must script the recovery's 7 catalog reads and advance
  the test clock when a turn selects a model that the replay catalog does not list (see
  `catalogPolls` in `OpenCode2AdapterV2.test.ts`).

## Merge log

Each line: date, upstream target and commit count, and what upstream took over from the fork.

- 2026-08-02 - Fork created from upstream `e60821f0e`.
- 2026-08-13 - Upstream `9e201941a` replaces the fork's Copy Thread ID.
- 2026-08-15 - Upstream `a5e29edee` desktop asset staging replaces the checked-in fork icon.
- 2026-08-28 - `acb599d2dc` (112 commits).
- 2026-09-03 - `fff33f9e8` (276). Selected-text side chats move to upstream assistant citations.
- 2026-09-04 - `163d86a78` (174).
- 2026-09-06 - `223ff4490` (293). Upstream shared project defaults replace the fork's new-chat
  provider, model, effort, and permission defaults.
- 2026-09-12 - `b1e223e2b0`. Upstream owns active-thread ordering and settled timestamps.
- 2026-09-20 - `7445aa733a` (336). Upstream owns reading-position restoration.
- 2026-09-27 - `de251fc297` (279).
- 2026-10-04 - `8ed276c246` (102, Orchestration V2). Upstream owns thread control, native forks,
  reference picking, and runtime defaults.
- 2026-10-04 - `efecd3cf8b` (127). Upstream owns Mermaid rendering.
- 2026-10-08 - `5e2225671f` (302). Upstream owns `t3_thread_launch` permission checks.
- 2026-10-10 - `a11f464133` (207).
- 2026-10-11 - `ed0f7b908b` (95).
- 2026-10-17 - `da7c4f234d` (775). Upstream owns the context-menu height limit.
- 2026-10-19 - `325a7e2ae4` (503). Fork migration 63 removed; see
  [fork guidelines](fork-guidelines.md#why-fork-migration-63-was-removed).
- 2026-10-24 - `d53873b6a4` (892). Upstream `thread.stop` replaces the fork's server-side Stop
  targeting.
- 2026-10-25 - `03d1a90915` (131).
- 2026-10-31 - `15fe283272` (1,078). Upstream owns side chats, Markdown tables, and the
  environment artwork chooser; the fork side-chat implementation and transient history cleanup are
  removed.
- 2026-11-03 - `cefb544af3` (482).
- 2026-11-05 - `1a0f605344` (333). Upstream owns side-chat permission inheritance.
- 2026-11-09 - `ad9e87111f` (351). Upstream owns side-chat composer inheritance.
- 2026-11-14 - `0200dcf242` (1,437).
- 2026-11-15 - `f5d86e31e8` (593).
- 2026-11-21 - `dd941b9c3b` (990). Upstream task folders; named worktrees now name the shared root.
- 2026-11-27 - `09418562d6`. Upstream owns sidebar hover cards and triage permissions.
- 2026-11-29 - `92ef2e3774` (591). Upstream thread rows and indefinite snooze. The fork Postponed
  section is removed; Postpone now means Snooze → Indefinitely. Workspace cards are rebuilt on the
  customizable rows.
- 2026-12-05 - `e6219c33a5` (1,677). Upstream's workspace-move busy check replaces the fork's own
  idle check for **Change worktree**.
