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
  update-feed precedence over pending provider updates in the sidebar. GitHub answers the
  latest-release feed URL with a redirect, and the desktop HTTP client does not follow redirects by
  default, so the fork update check must follow them.

#### Telemetry is off by default

- What: Product telemetry is upstream's system, with one difference: an install with no saved choice
  starts at **Off**, not **Minimal**. Settings and the telemetry environment variables can still turn
  it on. The welcome page says telemetry is off instead of that T3 Code collects data. Mobile connection traces depend on the phone's own switch.
- Why: Keep product usage and account data on the maintainer's machines unless they choose to share.
- Merge notes: The default is `DEFAULT_TELEMETRY_TIER` in the settings contract. Upstream tests that
  save no tier expect Minimal; give them a tier. Relay tracing asks two separate questions: does the
  environment allow it, and what did the user save. Callers that only ask the first must not apply
  our Off default, or opting in from Settings never enables relay traces.

#### Multiple desktop windows

- What: **File → New Window** (Cmd/Ctrl+N) opens another app window on the running environment.
  Native requests use their sending window; menu actions use the focused window. One window hosts
  the environment's native browser tabs, and the oldest remaining window takes over when it closes.
  Preview tabs have a per-window identity.
- Why: Work in two threads side by side.
- Merge notes: Preview pages and login popups must never gain app privileges. Close only the closed
  window's previews, and flush bounds for every window on quit.

### Sidebar

#### Postpone

- What: Use the bed button on an active thread or choose Postpone in the single or bulk menu.
  The thread moves to Snoozed until woken. An indefinite snooze shows the thread age without
  an infinity mark. A timed snooze shows the wake time.
- Why: Park a thread without choosing a wake time or marking it finished.
- Merge notes: Keep the native Snoozed rows, groups, storage and wake rules.
  Postpone uses Snooze → Indefinitely. Only the thread header menu shows the bed icon; the
  text-only sidebar menus and the command palette show no icon.

#### Snoozed order matches wake labels

- What: Snoozed sorts by the rounded wake time that the row label shows, not the exact wake time.
  Rows with the same label put the youngest thread first. Thread groups still list first, and
  members in a group use the same rule. Shared client runtime, so web, desktop and mobile.
- Why: Two rows that both showed "3h" could appear in any age order.
- Merge notes: The rule lives in `packages/client-runtime/src/state/threadSettled.ts` and
  `threadList.ts`. The next wake timer looks for the earliest wake time itself, because the first
  row is not always the earliest. Mobile reorders only at wake deadlines.

#### Automatic thread groups

- What: Settings → Fork → Options saves ordered group names and conditions on one server.
  With Labs → Thread groups on, the first user message and project can place a new thread
  in a native group. The first matching rule wins. Manual choices take precedence.
- Why: Recurring requests such as PR reviews belong together even across projects.
- Merge notes: Keep the listener on live first runs only. Use the title model selection and
  fallback, with a separate Text Generation request. Rules live in settings JSON. The native
  group command can skip snooze inheritance for automatic placement. Keep this option private
  to the server. Do not add a persistent effect, event, or migration.

#### Working threads leave their group

- What: Settings → Fork → **Working threads leave their group** (device-local, on by default).
  With the Working section and thread groups on, a running thread in a group lists alone in
  Working and returns to its group in Active when it stops. A pinned group keeps its members in
  Pinned. The group can show a heading in Active and in Working. Web and desktop only; mobile keeps
  upstream behavior because it has no Fork settings.
- Why: Threads at the top of the sidebar wait for the user, and threads that work leave. Upstream
  keeps a whole group in place while members run (#51571).
- Merge notes: The seam is the `groupedThreadsEnterWorking` input of `partitionThreadList` and the
  sidebar's optimistic-drop section check. Do not restore upstream's old whole-group move into
  Working. Working uses a section-scoped collapse key, so collapsing a group in Active does not hide
  its working member.

#### Shelf trays and Fork UI Changes

- What: Settings → Fork → **Fork UI Changes** (device-local, on by default) gates small interface
  changes. When on, and with the shelf dock off, Working, Snoozed, and Settled sit on full-width
  tinted trays that continue through the footer, and shelf headers show horizontal lines.
- Why: Tell a shelf row from an Active row even when its header has scrolled away.
- Merge notes: Upstream theme CSS can only target `data-` attributes and exposes none for shelf
  rows, so the trays stay fork CSS. The list stays flat for drag and drop, so each row paints its
  own part of the tray. Thread group headings are tray rows too; members a collapsed group hides
  are not. Mix the tint in sRGB; OKLab gives a near-black tray on the default dark sidebar.

#### Shelf dock

- What: Settings → Fork → **Shelf dock** (`forkSidebarShelfDock`, device-local, on by default).
  Working, Snoozed and Settled show as a row of tabs above the sidebar footer. One shelf opens at a
  time, in a panel above the tabs. The panel is as tall as its rows up to a limit, then it scrolls.
  The user drags the top edge of the panel to set its height, also taller than its rows. That
  height stays when the user changes to another shelf that has rows. It goes back to the default
  when the user closes the dock, double-clicks the edge, or reloads the app. A shelf with no
  thread keeps a dimmed tab, and its panel shows one line that says the shelf has no thread. The
  Working tab shows only when the Working section is on. A closed shelf does not show the open
  thread. A thread dropped on the Settled tab settles. When off, the sidebar is the upstream one.
  Web and desktop.
- Why: Shelf headers in the thread list looked like thread rows, and an open shelf pushed Active
  out of view.
- Merge notes: Upstream still builds one flat list. `ForkShelfDockList` replaces the `<ul>` tag of
  the list in `Sidebar.tsx`. It splits the list children at the first `SidebarSectionHeader` and
  renders the rest through a portal into `ForkShelfDockSlot`, between the list and the footer. The
  rows stay the elements that upstream made. If upstream wraps or renames the shelf headers, the
  dock finds none and the upstream shelves show: the `fork shelf dock` test in
  `Sidebar.browser.test.tsx` fails then.
  The other seams in `Sidebar.tsx` are each one expression: the three shelf expanded states
  (`useForkShelfDockShelfExpanded`), the visible shelf rows (`useForkShelfDockShelfRows`),
  `shelfTrayEdges`, `isContextDrag` and the drag scroll check (`forkShelfDockOwnsDrag`), the
  sorting strategy, the collision detection, the action sweep list, and the drag reach
  (`resolveForkShelfDockDragReachExcess`). `SortableSidebarMarker` is exported for the tabs. A tab
  keeps the row id, test id, `aria-expanded` and marker id of the upstream header, so keyboard
  navigation, tests and the drop on Settled work unchanged. Rows in the dock do not sort. A drag
  from the dock is a context drag, the same as upstream Working rows.
  Upstream lists the open thread as a row below a collapsed shelf header. The dock removes that
  row from the visible shelf rows, so selection and thread jumps do not use a row that is not on
  screen. The tab of that shelf takes the route reveal of that row (`revealOpenThread`). If it did
  not, the reveal would stay pending and undo the next project filter.
  The drag reach seam repeats the upstream height of one hint row (`36 * scale + 1`). If upstream
  changes how it sizes the drag reach, change that seam with it.
  Upstream gives Working and Snoozed no header while they have no thread. The dock opens those
  two from its own open-shelf state. A shelf with a header still opens through the upstream
  toggle. An empty open Settled shelf shows the upstream drop hint in the place of the empty
  line while a thread drags.
  A new prop on `SidebarSectionHeader` is a type error in `ForkShelfDock.tsx`
  (`HandledShelfHeaderProp`): show the prop on the tab, or add it to that list.
  The dock keeps its open shelf in its own local storage key and does not write the upstream
  expanded keys. It keeps the height in memory only, so a bad height cannot come back later. `Sidebar.browser.test.tsx` turns the dock off with one mock of
  `useForkShelfDockEnabled`, so upstream tests cover the upstream shelves. Only the
  `fork shelf dock` test turns it on.
  Upstream scenarios and the client metrics script start the real app with default settings, so
  they get the dock. A script fails there if it sets an upstream expanded key, opens two shelves,
  or expects the row of the open thread below a closed shelf header.

#### Snoozed and Settled row layouts

- What: Settings → Fork → **Full cards in Snoozed** (`forkFullSnoozedCards`, device-local, on by
  default). When on, loose Snoozed threads show as full cards, like Active, and threads in a group
  keep the two-line group row. When off, and always in Settled, loose threads use the one-line row
  and threads in a group use a one-line group row (`outline-compact`). A Snoozed card keeps the
  Snoozed row's Wake action and wake time, not Active's actions. Web and desktop.
- Why: Rows in a thread group matched neither the Snoozed nor the Settled layout around them.
- Merge notes: The whole choice is the `compactShelf` check where `Sidebar.tsx` picks each row's
  variant. Keep the key name so saved preferences stay valid. The compact group row shares the
  group's indent, connector and surface-level `content-visibility` hint with outline rows.

#### Sidebar row details

- What: The default row shows the branch. If Git reports that the assigned worktree is no
  longer a checkout, the branch slot shows **Worktree unavailable** with a warning icon.
  Compact layouts show only the icon. Both show the last known branch on hover.
  Threads in a group show the status label (Done, Working, Failed) next to its icon, like
  loose threads. Upstream shows only the icon there.
  Settled and search-result project icons keep their colors. Ages use the relevant clock
  for the section.
- Why: Identify the project and branch without opening the thread.
- Merge notes: Upstream owns row layout, ordering, drag and drop, and thread groups. Preserve
  custom layouts and the native Labs switch for groups. Use the existing checkout status
  so project roots, plain task folders and pending Git queries do not trigger the warning.

#### Issue badge opens the issue

- What: Web and desktop. On a thread with one linked issue, the issue badge in the sidebar and under
  the composer opens that issue in the right panel. With several issues it opens Linked items.
- Why: Upstream always opens Linked items, but its pull request badge opens a single pull request
  directly. Upstream's Nitro mobile app already opens a single issue directly.
- Merge notes: Drop this when upstream fixes it. The badge and the issue rows share
  `openLinkedIssue`, so both keep modified clicks for the browser.

#### Hover sidebar reveal

- What: Holding the pointer at the left window edge shows the collapsed sidebar as a temporary
  overlay. Leaving closes it after a short delay; Escape dismisses it. The main view keeps its width.
- Why: Reach thread navigation without giving up horizontal space.
- Merge notes: Upstream's collapsed sidebar wrapper is inert. Clear the inert state while the
  overlay is open, or no click inside it works.
  Keep the overlay above all chat content, including the prompt navigator and the terminal drawer,
  and below dialogs. Set this on the sidebar, not on the navigator: upstream restructures the
  navigator often, and the 2026-12-19 merge lost a fix made there. `sidebar.browser.test.tsx`
  checks what is painted on top.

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
  priority. Project switching respects upstream’s environment filter.

### Worktrees

#### Named worktrees and checkout changes

- What: Rename in the Worktree Manager changes the directory for every thread in that checkout.
  The Git branch keeps its name. Edit workspace moves one idle thread to an existing checkout or a
  new named worktree. A new thread cannot name its worktree: the composer's name control was
  removed, so the server names the directory and branch.
- Why: Reuse a checkout and keep its directory recognizable without moving other threads.
- Merge notes: Use upstream's workspace picker and strip as they are. In Edit workspace, keep
  explicit names through launch and reject collisions without adding suffixes. Preserve task folder leases, relative paths and rollback of Git registrations and saved paths.
  Update the branch and path together after the server checks that the thread is idle. In the
  sidebar row menu, Edit workspace sits directly above upstream's Organize submenu, not inside it.

#### Auto workspace

- What: **Auto** is a third choice beside Current checkout and New worktree, in the workspace
  picker of a new thread and in Settings → Threads → Workspace (global and per project). On send,
  the title model decides whether the first prompt asks for work in the project. A prompt that
  only wants an answer, such as a PR review, an article summary, a plain question or a greeting,
  starts in the current checkout. Every other prompt starts in a new worktree, as do a doubtful
  prompt, a model failure and a 20-second timeout. Web and desktop only; mobile, the CLI and MCP
  start an Auto project in a new worktree. Settings → Fork → **Auto workspace**
  (`forkOfferAutoWorkspace`, device-local, off by default) offers the choice. Off, the pickers and
  the workspace toggle have only the two upstream modes, and a saved Auto default starts as New
  worktree. The same happens on a server that prepares worktrees while the user types (Labs →
  Fast worktree checkout, on Windows and Linux).
- Why: With New worktree as the default, read-only prompts created worktrees nobody needed.
- Merge notes: Do not widen `ThreadEnvMode`. Auto is the separate setting `forkAutoWorkspace` on
  top of `defaultThreadEnvMode: "worktree"`, so upstream clients and the shared desktop settings
  file keep a valid mode. A draft stays a worktree draft while Auto and records an explicit pick
  in its own `autoWorkspace` field. The decision is the RPC `fork.autoWorkspace.decide`, behind
  `capabilities.fork.autoWorkspace`. It asks through its own Text Generation operation,
  `generateWorkspaceChoice`, with its own prompt in `workspaceChoicePrompt.ts`. Do not fold it
  into the thread group classifier: that prompt answers "none" to anything it is unsure of, which
  sent a greeting to a worktree. Upstream's prepared worktree starts before Auto could decide
  against one, so `supportsForkAutoWorkspace` turns Auto off when the server has both
  `fastWorktreeCheckout` and the `createWorktreeAhead` capability. Macs never send that
  capability; if upstream adds it there, Auto turns off on Macs too. A new upstream provider needs
  the operation too. The send path
  asks right before it plans the turn and changes only local values, so a failed send restores an
  Auto draft. Run `evals/auto-workspace` after changing the prompt.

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
  `chat.newSide`). These appear in Settings → Keybindings and the command palette.
  **Composer: Toggle Workspace** (no default shortcut, command ID `composer.toggleWorkspace`)
  switches a new thread between Current checkout, New worktree and Auto. It appears only in
  Settings → Keybindings, like the other composer control shortcuts. Tab in the composer of a new
  thread runs the same toggle (web and desktop), in place of moving focus. It is a fixed gesture,
  not a keybinding, so it runs after the composer's own Tab handling, such as an open command
  menu. Tab is untouched where the workspace cannot change, such as a thread with messages.
- Why: Common thread actions without the mouse.
- Merge notes: Cmd+W closes terminals and right-panel tabs first (upstream behavior), then settles.
  Prompt navigation moves by prompt index through the minimap's selection, not by scroll pixels.
  Upstream handles previous and next turn shortcuts. Keep the saved prompt shortcuts and the
  first and last prompt actions on the same minimap.
  Keep the `chat.newSide` ID so saved bindings stay valid.

#### Selected-text actions

- What: Ask in side chat first opens the same comment editor as Cite, then **Save** leaves the
  quote unsent in a new side chat and **Send** sends it. Ask in new thread creates a draft with
  the quote and a source reference. Inside a side chat, Ask in parent adds the quote to the
  parent draft. All of them also support HTML selections, where Ask in new thread carries the
  quoted text without a link to its place in the page.
- Why: Keep the source when asking about a passage.
- Merge notes: Upstream owns Ask in side chat and its shortcuts, and opens a fresh side chat at
  once. Keep the comment step before it (`SideChatCitationPopover`); the 2026-12-12 merge lost it.
  Upstream owns the selection menu on messages and HTML renders. The fork adds its two
  destinations through that menu's `selectionThreadActions` input and the comment step around it.

#### HTML previews and citations

- What: Headless HTML preview and published HTML assets share one sandbox policy. Previews, visual
  replies, and saved HTML attachments get a page-local in-memory `localStorage`. Citations in
  rendered HTML are upstream's. The fork's earlier v2 citation links still read, as plain message
  citations.
- Why: Generated pages that read storage at startup rendered blank in the opaque-origin frame.
- Merge notes: Inject at serve time; downloads keep the original bytes. The iframe keeps its opaque
  origin. All inline HTML goes through the one fork serving path, which also adds upstream's
  selection script; a second upstream path for the same files would never run.

#### Thread links in HTML renders

- What: A `t3-thread://` or hosted thread link in an agent's HTML page opens that thread in T3 on web
  and desktop. The `html_render` description tells agents to use these links. Mobile has no native
  handling, so the hosted link opens in the browser.
- Why: Reports can link each PR to its review thread. Upstream's page bridge reports only http(s)
  links, and it sends hosted thread links to the browser.
- Merge notes: The page script that rewrites `t3-thread://` links to hosted ones is separate from
  upstream's one-line bootstrap script. Keep it separate, so upstream edits to that line do not
  conflict. It must listen on `window`, to run before the bootstrap's listener on `document`.

#### Links in thread details

- What: The thread details panel on web and desktop has a **Links** row. It is always there, shows
  the link count (also `0`), and starts closed. Open, it lists each web, pull request, and file link
  in the thread's user and assistant messages once, in the order the conversation first writes
  them, drawn as the chat draws them, with filters by kind. Opening it in a thread with unloaded
  history downloads the transcript once to read the earlier messages; until then the count ends in
  `+`. Mobile does not have it.
- Why: Finding a link meant reading the thread again message by message.
- Merge notes: No server, contract, or database change: it reads upstream's thread transcript
  endpoint and keeps only the extracted links in memory. Upstream seams are the `links` item and
  block in `threadDetailsItems.ts`, one block in `ThreadDetailsPanel.tsx`, and one selector in
  `ThreadDetailsCard.tsx` that keeps the scrolling list out of the density measurement. The row
  copies the collapsible row of the usage limits block, so restyle both together. Links render
  through `ChatMarkdown`, so a click does what it does in the chat; do not copy link handling. It
  has no jump to the source message, and omits citations and thread links. If upstream ships its
  own links or sources list, delete ours.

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

- What: Settings → Fork → **Accounts in Usage** can exclude one Claude or Codex account's history
  from Cost and Tokens, per server. Limits and the ability to run agents do not change. The preference is
  `forkUsageDashboardIncluded: false` in the provider instance config in `settings.json`.
- Why: Keep a work account out of personal cost totals.
- Merge notes: The switch is on the Fork page so that upstream can redesign its provider settings.
  Every save there must keep unknown keys in the provider config, or the choice is lost. Filter
  raw instance config before upstream's schema decoding. This composes with
  upstream's usage access: only enabled, allowed accounts are read. The implicit default-home scan
  must not bring back an excluded account's history, but an included account that shares the
  directory still counts.

### Providers

#### Claude session cron jobs and restarts

- What: Refuse a model or settings change that would restart Claude while a session job is pending.
- Why: A restart silently discards the scheduled job.
- Merge notes: Upstream tracks jobs from the Stop hook and keeps idle sessions alive. Use that
  same state for stale-process and replacement checks. An explicit stop remains available.

#### Claude agent threads (`/agent <name>`)

- What: In a Claude thread, `/agent <name> [prompt]` starts a new thread in the same project and
  checkout folder, with no inherited conversation. Its Claude session runs as that agent, like
  `claude --agent <name>`. The agent sets the model, effort and instructions, so T3 sends none,
  and the thread refuses a later model or provider change. The thread payload stores
  `providerAgentName`; there is no migration. Web, mobile and mobile-nitro offer the command;
  web shows an agent badge and a locked model picker. The MCP launch tool takes
  `providerAgentName` too, only in its own environment: it refuses to forward one to a linked
  environment, which could be an older server that drops it. Its description changed without an
  eval run (no API key); it says to use the field only when the user asks. On web, a new thread's
  draft also takes the command and starts the agent thread from the draft's model, modes and
  checkout. A draft set to New worktree refuses it with a message, because the agent launch does
  not prepare worktrees. Mobile drafts do not offer it yet.
- Why: Run a project agent with its own hooks (for example a security watcher) from T3.
- Merge notes: Clients offer the command only when the server advertises
  `capabilities.fork.providerAgents`, because an older server would silently drop the name.
  Before Claude starts, `ClaudeProviderAgent.ts` refuses the turn when the agent's folder (the
  main checkout, for a worktree, passed as `projectConfigRoot`) is not trusted in the provider's
  `.claude.json`: Claude skips an agent's frontmatter hooks there without an error, and its
  control requests do not show it. The check accepts only the exact folder. If upstream adds
  provider agents, keep the trust refusal.

#### Model names keep their space in the picker

- What: In a web and desktop model picker row, the backend label (such as "ShipHero LiteLLM") gives
  up its space before the model name is cut. Upstream shrinks both together. The mobile apps never
  put the backend on the name's line, so they do not need this.
- Why: Models from an OpenCode gateway have long names, such as `gemini/gemini-4-neon`, and the row
  cut both texts until neither was readable.
- Merge notes: The whole change is the backend label's flex classes in `ModelListRow.tsx`. Do not
  replace them with a large shrink factor: the name still loses a fraction of a pixel, and the
  browser cuts it. Drop the change if upstream gives the model name priority.

#### OpenCode 2 Auto mode

- What: OpenCode 2 threads offer **Auto** with the behavior of OpenCode's own `--auto`. T3 sends no
  `shell`, `edit` or `external_directory` ask rules, so OpenCode's agent and the user's
  `opencode.json` decide. T3 answers "once" to each permission ask and shows no approval. An ask
  that the organization policy marks `metadata.required` still goes to the user. Deny rules stay in
  force. No reviewer checks the actions. OpenCode 1.x has no Auto. Server only; every client reads
  the supported modes from the provider.
- Why: Upstream's Auto for OpenCode sends the Supervised rules, so every command asked. Supervised
  and Full access also override the user's `opencode.json`; Auto is the one mode that respects it.
- Merge notes: Upstream offers Auto for OpenCode 2 with the Supervised rules. Keep Auto's mode
  rules empty in `sessionRules`, and keep agent path allows and session grants out of Auto: each is
  an allow rule that can override a user's deny. This is a deliberate exception to "never emulate
  missing permission modes" in `docs/internals/03_providers.md`. A subagent's ask follows its
  thread's mode. A mode change reaches OpenCode at the next turn, so an ask that is already pending
  stays with the user. Forms are never answered automatically.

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
- 2026-12-12 - `bf03d61ac9` (1,929). Upstream owns thread groups and Snoozed layout, Ask in side chat and Claude session cron tracking. Retired workspace cards, colors, pills and scoped percent references.
- 2026-12-15 - `1d6eb86229` (1,254). Upstream's native workspace picker replaces the fork's H3 workspace picker.
- 2026-12-19 - `f3124f282b` (1,431). Upstream adds previous and next turn shortcuts and owns
  timed wake labels. The fork keeps saved prompt shortcuts, first and last prompt navigation,
  and age labels for indefinite snoozes.
- 2026-12-24 - `10f00c468b` (1,988). Upstream owns telemetry (the fork only defaults it to Off) and
  citations in HTML renders. Per-thread **Notify me** is removed without a replacement.
- 2026-12-27 - `54edf6af83` (257, stable v0.1.18). Upstream redesigned the provider settings, so
  account usage exclusion moved to the Fork page. Auto workspace is off where upstream prepares
  worktrees while the user types.
