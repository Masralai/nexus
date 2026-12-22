/**
 * Documentation content for the /docs route.
 *
 * Structure mirrors a multi-page manual: groups of pages, each page a list of
 * typed blocks rendered by components/Docs.tsx. All copy lives here.
 */

import { LINKS } from "./content";

export type DocStep = { title: string; text?: string; code?: string; shell?: boolean };

export type DocBlock =
  | { kind: "p"; text: string }
  | { kind: "h3"; text: string }
  | { kind: "code"; code: string; label?: string; shell?: boolean }
  | { kind: "steps"; items: DocStep[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "list"; items: string[] }
  | { kind: "callout"; tone: "note" | "tip" | "warning"; text: string }
  | { kind: "cards"; items: { title: string; href: string; text?: string }[] };

export type DocPage = {
  slug: string;
  number: string;
  group: string;
  title: string;
  lede: string;
  blocks: DocBlock[];
};

export type DocGroup = {
  title: string;
  pages: DocPage[];
};

type RawPage = Omit<DocPage, "number">;
type RawGroup = { title: string; pages: RawPage[] };

/* ------------------------------------------------------------------ */
/* Block constructors                                                  */
/* ------------------------------------------------------------------ */

const p = (text: string): DocBlock => ({ kind: "p", text });
const h3 = (text: string): DocBlock => ({ kind: "h3", text });
const sh = (code: string, label?: string): DocBlock => ({
  kind: "code",
  code,
  shell: true,
  ...(label !== undefined ? { label } : {}),
});
const raw = (code: string, label?: string): DocBlock => ({
  kind: "code",
  code,
  ...(label !== undefined ? { label } : {}),
});
const table = (head: string[], rows: string[][]): DocBlock => ({ kind: "table", head, rows });
const list = (items: string[]): DocBlock => ({ kind: "list", items });
const steps = (items: DocStep[]): DocBlock => ({ kind: "steps", items });
const note = (text: string): DocBlock => ({ kind: "callout", tone: "note", text });
const tip = (text: string): DocBlock => ({ kind: "callout", tone: "tip", text });
const warn = (text: string): DocBlock => ({ kind: "callout", tone: "warning", text });
const cards = (items: { title: string; href: string; text?: string }[]): DocBlock => ({
  kind: "cards",
  items,
});

const page = (
  slug: string,
  group: string,
  title: string,
  lede: string,
  blocks: DocBlock[],
): RawPage => ({ slug, group, title, lede, blocks });

/* ------------------------------------------------------------------ */
/* Cover + install                                                     */
/* ------------------------------------------------------------------ */

export const DOCS_COVER: {
  eyebrow: string;
  title: { text: string; accent?: boolean }[];
  lede: string;
} = {
  eyebrow: "Documentation",
  title: [{ text: "The Nexus" }, { text: "manual.", accent: true }],
  lede: "Everything you need to install Nexus, connect a provider, and run real tasks from your terminal. One binary, any model, durable sessions.",
};

export const DOCS_QUICK_INSTALL = [
  { label: "macOS & Linux", code: `curl -fsSL ${LINKS.install} | sh` },
  { label: "Windows", code: `irm ${LINKS.installPs1} | iex` },
];

/* ------------------------------------------------------------------ */
/* Overview page (/docs)                                               */
/* ------------------------------------------------------------------ */

export const DOC_OVERVIEW: DocBlock[] = [
  h3("Install in one command"),
  p("On macOS or Linux:"),
  sh(DOCS_QUICK_INSTALL[0].code),
  p("On Windows (PowerShell):"),
  sh(DOCS_QUICK_INSTALL[1].code),
  p("Run `nexus` inside a project folder to connect a provider, pick a model, and start a session. See Install & update for checksums, mirrors, source builds, and updates, or follow the Quickstart for a guided first task."),
  h3("Find what you need"),
  cards([
    { title: "Install & update", href: "/docs/install", text: "One command per platform, verification, and updating." },
    { title: "Quickstart", href: "/docs/quickstart", text: "Launch, connect a provider, pick a model, run your first turn." },
    { title: "The shell", href: "/docs/shell", text: "Composer keys, slash commands, overlays, and steering." },
    { title: "Sessions", href: "/docs/sessions", text: "SQLite storage, resume, fork, revert, export, and compaction." },
    { title: "Providers & models", href: "/docs/providers", text: "13 presets, custom endpoints, model capabilities, and cost." },
    { title: "Tools", href: "/docs/tools", text: "All 28 built-in tools and how permissions gate them." },
    { title: "Safety", href: "/docs/approvals", text: "Approvals, credentials, privacy, and security guards." },
    { title: "Extend", href: "/docs/extend", text: "Skills, commands, agents, MCP, LSP, plugins, and formatters." },
    { title: "Local server & SDK", href: "/docs/server", text: "Loopback service, HTTP API, SSE events, and typed client." },
    { title: "Headless & CI", href: "/docs/headless", text: "One-shot runs, NDJSON output, exit codes, and eval gates." },
    { title: "CLI reference", href: "/docs/cli", text: "Every command, flag, and exit code." },
    { title: "Troubleshooting", href: "/docs/troubleshooting", text: "The most common failures and how to clear them." },
  ]),
  h3("What sets Nexus apart"),
  list([
    "Model-agnostic: Anthropic, OpenAI Chat and Responses, Gemini, Azure, OpenRouter, Groq, DeepSeek, xAI, Mistral, Cohere, Command Code, Ollama, or any OpenAI-compatible endpoint.",
    "BYOK and local-first: keys resolve from the environment or `~/.nexus/credentials.json`; sessions live in SQLite at `~/.nexus/nexus.db`; no accounts, telemetry, or hosted layer.",
    "Durable sessions with typed parts: resume, revert, fork, export, and import without losing the thread.",
    "A real permission gate: readonly tools auto-allow, read-only shell commands auto-allow inside cwd, and everything else asks or denies per configurable rules.",
    "28 tools and parallel sub-agents: file ops, search, persistent PTY shell, snapshots, todos, LSP, MCP, background jobs, git worktrees, web fetch/search, and task.",
    "Local HTTP API and SDK: `nexus serve` exposes a typed route contract, SSE event streams, and WebSocket PTYs.",
  ]),
  warn("Nexus does not sandbox at the OS level. The permission gate and workspace boundary are policy guards, not a container."),
  h3("Related"),
  cards([
    { title: "How Nexus works", href: "/docs/how-it-works", text: "The mental model and one turn step by step." },
    { title: "Coming from other agents", href: "/docs/coming-from", text: "Shared discovery locations and concept mapping." },
    { title: "Best practices", href: "/docs/best-practices", text: "Habits that make Nexus faster, cheaper, and safer." },
    { title: "Session format", href: "/docs/session-format", text: "Database tables, part types, and export schema." },
  ]),
];

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

const RAW_GROUPS: RawGroup[] = [
  {
    title: "Get started",
    pages: [
      page("install", "Get started", "Install & update", "One command per platform. The installer verifies a checksum and drops a single binary.", [
        sh(DOCS_QUICK_INSTALL[0].code, "macOS / Linux"),
        p("Installs `nexus` to `~/.local/bin` (override with `NEXUS_BIN`) and verifies the release asset against `checksums.txt`."),
        sh("nexus --version"),
        sh(DOCS_QUICK_INSTALL[1].code, "Windows (PowerShell)"),
        p("On Windows the installer writes `%USERPROFILE%\\.local\\bin\\nexus.exe`, adds that directory to your user `PATH`, and verifies SHA-256. ARM64 downloads the amd64 build, which runs under x64 emulation."),
        h3("Without installing"),
        p("Run it from source with Bun:"),
        sh(`git clone https://github.com/masralai/nexus
cd nexus
bun install
bun run src/cli/main.ts --help`),
        h3("Build a standalone binary"),
        sh(`bun install
bun run build:compile   # -> dist/nexus
./dist/nexus --help`),
        table(
          ["Platform", "Release asset"],
          [
            ["Linux x64", "`nexus-linux-amd64`"],
            ["Linux arm64", "`nexus-linux-arm64`"],
            ["macOS x64", "`nexus-darwin-amd64`"],
            ["macOS arm64", "`nexus-darwin-arm64`"],
            ["Windows x64", "`nexus-windows-amd64.exe`"],
          ],
        ),
        p("Every `v*` tag publishes those assets plus `checksums.txt`."),
        h3("Updating"),
        p("Re-run the install command for your platform. It fetches the latest release, verifies the checksum, and replaces the binary in place."),
        tip("Use a fork or mirror with `NEXUS_INSTALL_REPO=myorg/nexus` before the install command."),
        p("Requirements: Bun 1.0+ to run from source, and an API key for one provider or a local Ollama instance."),
      ]),

      page("quickstart", "Get started", "Quickstart", "From an empty prompt to a saved session in four steps.", [
        steps([
          { title: "Launch the shell", text: "Open Nexus in the current directory.", code: "nexus", shell: true },
          { title: "Connect a provider", text: "Run `/key` and pick Anthropic, OpenAI, Gemini, OpenRouter, Groq, DeepSeek, Ollama, or Other. The key is verified and saved to `~/.nexus/credentials.json` with mode `600`." },
          { title: "Pick a model", text: "Run `/model` for preset suggestions, or type a custom model id." },
          { title: "Run a task", text: "Type in the composer and press Enter, or go headless:", code: `nexus run "add tests for session resume" --yes`, shell: true },
        ]),
        tip("Environment variables always win over the credentials file. Set `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `GEMINI_API_KEY` to keep keys off disk entirely."),
        p("Every turn is persisted to SQLite and the shell footer shows mode, model, active skills, context usage, and the step count."),
        h3("Headless in one line"),
        sh(`nexus run "add tests for session resume" --yes`),
        p("Add `--attach` to drive the turn through a running `nexus serve` service instead of the in-process engine."),
      ]),

      page("how-it-works", "Get started", "How Nexus works", "The mental model: a Session is advanced by Turns; each Turn is a loop of provider steps and gated tool calls.", [
        p("Nexus is not a hosted platform. A single binary reads your config and credentials, builds a provider adapter, and runs a Turn loop. Sessions persist locally in SQLite."),
        table(
          ["Layer", "Role"],
          [
            ["Provider adapter", "Streams text and tool calls for one model family"],
            ["Turn loop", "Builds the prompt, streams responses, gates and executes tools, records usage"],
            ["Session store", "SQLite rows for sessions, typed parts, usage, jobs, and permissions"],
            ["Permission gate", "One allow / deny / ask decision per tool call"],
            ["Tool registry", "Built-in tools plus MCP tools, plugins, and agent subsets"],
            ["Runtime controls", "Persistent PTY, LSP servers, MCP clients, jobs, worktrees, after-edit hooks"],
            ["Local service & SDK", "Optional loopback HTTP API, SSE events, WebSocket PTYs, typed client"],
          ],
        ),
        h3("One Turn, step by step"),
        steps([
          { title: "Assemble the system channel", text: "Policy, mode guidance, agent prompt, tool guidance, project instructions, active skills, and an environment block (cwd, platform, date, model, git summary). Stable text comes first for prompt caching." },
          { title: "Build the prompt", text: "Stored tool results are truncated to per-tool token budgets for the request only. Durable history is not mutated." },
          { title: "Maybe compact", text: "When prompt usage crosses `compactThreshold`, the compact model summarizes older context and replaces it with a synthetic `[prior context]` message." },
          { title: "Stream from the provider", text: "Text streams to the client; tool calls are collected. Usage is recorded and used to calibrate the token estimator." },
          { title: "Gate and execute tools", text: "Each call goes through the permission gate. Approved calls execute in parallel and their results are appended as typed parts." },
          { title: "Repeat or complete", text: "The loop continues until the model returns no tool calls, the step limit is reached, or the turn is aborted. A title is generated for completed sessions." },
        ]),
        p("The outcome is recorded as session status: `running`, `done`, `aborted`, `error`, or `limit`."),
        h3("Key seams"),
        list([
          "Turn launcher (`src/cli/launch.ts`) builds the provider, compact provider, registry, and store once per workspace/model.",
          "Permission gate (`src/engine/permission.ts`) decides allow, deny, or ask for one tool call.",
          "Agent mode (`src/engine/mode.ts`) advertises readonly tools only in plan mode and denies write/edit/bash.",
          "Prompt assembly (`src/engine/prompt.ts`) keeps durable policy in the system channel and history in the message list.",
        ]),
        cards([
          { title: "Best practices", href: "/docs/best-practices", text: "Habits that get the most out of the loop." },
          { title: "Sessions", href: "/docs/sessions", text: "How turns are stored and resumed." },
          { title: "Providers", href: "/docs/providers", text: "Adapters, endpoints, and keys." },
          { title: "Tools", href: "/docs/tools", text: "The toolbelt and permission gate." },
        ]),
      ]),

      page("coming-from", "Get started", "Coming from other agents", "Nexus reuses familiar discovery locations and keeps its own config in .nexus.json.", [
        p("Nexus does not import another agent's configuration. It does reuse some shared discovery locations so existing skills and instructions keep working."),
        table(
          ["What", "Where Nexus looks"],
          [
            ["Project instructions", "`AGENTS.md` from the repo root to cwd, plus `.nexus/AGENTS.md`"],
            ["Global instructions", "`~/.nexus/AGENTS.md` and `~/.agents/AGENTS.md`"],
            ["Skills", "`./.agents/skills`, `~/.agents/skills`, `~/.claude/skills`, `~/.cursor/skills-cursor` (first match wins)"],
            ["Config", "`~/.nexus.json`, then the nearest project `.nexus.json`"],
            ["Credentials", "`~/.nexus/credentials.json` (env vars always win)"],
            ["Sessions", "`~/.nexus/nexus.db` (SQLite)"],
          ],
        ),
        
        note("Nexus has no hosted account, no marketplace, and no telemetry. Everything is local files and environment variables."),
      ]),

      page("best-practices", "Get started", "Best practices", "Practical habits that make Nexus faster, cheaper, and safer.", [
        h3("Plan before you build"),
        p("Start in plan mode (`/plan` or `Shift+Tab`) for exploration. Plan mode advertises only readonly tools and denies `write`, `edit`, and `bash`, so the model cannot mutate anything while it maps the code."),
        h3("Keep instructions close"),
        p("Put repo-wide conventions in the root `AGENTS.md` and directory-specific rules in nearer files. Nearer files appear later in the prompt and win. Use `@path` imports for shared snippets instead of duplicating them."),
        h3("Prefer tools over shell"),
        p("Use `read`, `list`, `glob`, `grep`, and `edit` instead of `bash cat`/`ls`/`find`/`sed`. They are cheaper, respect `.gitignore`, and are auto-allowed. Reserve `bash` for builds, tests, and commands that need a shell."),
        h3("Steer instead of restarting"),
        p("While a turn runs, keep typing and press Enter. The line is queued and applied at the next provider boundary. Use `Ctrl+C` only when the direction is wrong."),
        h3("Scope permissions deliberately"),
        p("Use `permission` rules to allow routine tools and deny dangerous patterns. Choose `always` on a permission prompt to remember a grant for the project. In unattended runs, `workspaceBoundary` keeps outside-cwd access denied."),
        h3("Use worktrees for parallel work"),
        p("Create a git worktree per task (`worktree_create`) and point a second Nexus session at that directory. Sub-agents inherit the parent workspace; worktrees isolate file changes."),
        h3("Watch the budget"),
        p("Set `compactThreshold` lower for long sessions or choose a cheap `compactModel`. Per-tool output is truncated for the prompt, but the durable session keeps full results."),
        tip("Run `nexus self-test` before a long headless job to confirm the provider streams."),
        cards([
          { title: "The shell", href: "/docs/shell", text: "Steering, slash commands, and overlays." },
          { title: "Skills", href: "/docs/skills", text: "Reusable opt-in playbooks." },
          { title: "Approvals", href: "/docs/approvals", text: "Shape the permission gate." },
          { title: "Git & worktrees", href: "/docs/git", text: "Isolate parallel changes." },
        ]),
      ]),
    ],
  },

  {
    title: "Using Nexus",
    pages: [
      page("shell", "Using Nexus", "The shell", "The interactive shell is an Ink TUI that streams the turn, keeps the composer live, and gates tools inline.", [
        p("Launch with `nexus` in a project directory. If a local service is already running, the shell attaches to it; otherwise it starts an embedded loopback service for the session."),
        h3("Layout"),
        list([
          "The stream viewport shows messages, tool calls, results, and streaming text with line wrapping.",
          "The composer stays editable while a turn runs so you can queue steering input.",
          "The footer shows mode, model, active skills, context usage, and the step count.",
          "Overlays handle provider/key entry, model and skill pickers, permission prompts, and questions.",
        ]),
        h3("Composer keys"),
        table(
          ["Key", "Action"],
          [
            ["Enter", "Send the prompt; during a turn, queue steering input for the next boundary"],
            ["Up / Down", "Walk input history, or move through an open slash menu"],
            ["Left / Right", "Move the cursor"],
            ["Shift+Tab", "Toggle plan or build mode when idle"],
            ["Ctrl+U / Ctrl+D", "Scroll the stream by a page"],
            ["PageUp / PageDown", "Scroll the stream by a viewport"],
            ["Mouse wheel", "Smooth line scrolling"],
            ["Escape", "Clear the composer or close a menu"],
            ["Ctrl+C", "Abort the running turn; when idle, exit"],
          ],
        ),
        h3("Mouse and selection"),
        p("The shell enables mouse reporting. Drag to select text in the stream; releasing copies the selection to the clipboard. Wheel scrolling is smoothed."),
        h3("Overlays"),
        list([
          "`/key` opens the provider picker, then prompts for a masked API key and verifies it before saving.",
          "`/model` lists suggested models for the active provider and offers a custom id field.",
          "`/skill` opens a searchable skill picker; `/agent` lists custom agents from `.nexus.json`.",
          "`/resume` lists sessions newest-first with title, model, and creation time.",
          "Permission prompts show the tool, reason, and input, and offer Approve, Always allow, or Deny.",
          "The `question` tool renders one prompt per question and blocks until answered.",
        ]),
        note("Running `/new` clears the current session view, active skills, and selected agent without deleting stored sessions."),
        cards([
          { title: "Slash commands", href: "/docs/slash", text: "Built-in and configured commands." },
          { title: "Keybindings", href: "/docs/keybindings", text: "The full key reference." },
          { title: "Steering", href: "/docs/steering", text: "Queue corrections mid-turn." },
          { title: "Terminal UI & themes", href: "/docs/theme", text: "Palette and color depth." },
        ]),
      ]),

      page("slash", "Using Nexus", "Slash commands", "Built-in slash commands, configured commands, and direct skill ids.", [
        p("Slash commands are handled locally in the shell. During a running turn, slash commands are unavailable and input is queued as steering instead."),
        h3("Built-in"),
        table(
          ["Command", "What it does"],
          [
            ["`/key`", "Connect a provider and save/verify its API key"],
            ["`/model`", "Set the model for this config (presets or custom id)"],
            ["`/skill [name|list|clear]`", "Activate a skill, open the picker, or clear active skills"],
            ["`/skills`", "Alias for `/skill`"],
            ["`/agent`", "Pick a custom agent from `.nexus.json`"],
            ["`/plan`", "Switch to read-only plan mode"],
            ["`/build`", "Switch to build mode"],
            ["`/resume`", "Pick a past session to continue"],
            ["`/new`", "Start a fresh session view"],
            ["`/help`", "List built-in and configured commands"],
            ["`/quit`, `/exit`", "Exit the shell"],
          ],
        ),
        h3("Configured commands"),
        p("Add commands under `commands` in `~/.nexus.json` or a project `.nexus.json`. A command is either a template string or an object with `template`, optional `description`, `agent`, and `model`."),
        raw(`{
  "commands": {
    "review": "Review $ARGUMENTS for bugs and missing tests",
    "release": {
      "template": "Prepare release $1",
      "description": "release checklist",
      "agent": "release"
    }
  }
}`, "~/.nexus.json"),
        table(
          ["Placeholder", "Expands to"],
          [
            ["`$ARGUMENTS`", "The full argument string after the command"],
            ["`{args}`", "Same as `$ARGUMENTS`"],
            ["`$1`, `$2`, …", "Positional arguments separated by whitespace"],
          ],
        ),
        p("A command's `model` (or the selected agent's `model`) overrides the model for that turn; if the command names an `agent`, that agent's prompt, tool list, and mode apply too. An unknown agent aborts the command."),
        h3("Skills as commands"),
        p("If a slash word matches a discovered skill id or name and is not a built-in or configured command, Nexus activates that skill. A skill with id `tdd` can be turned on with `/tdd`."),
        note("`/help` prints built-in commands plus configured commands with their descriptions or template prefixes."),
      ]),

      page("modes", "Using Nexus", "Plan & build modes", "Plan mode is read-only by construction; build mode opens the full toolbelt.", [
        table(
          ["Mode", "Advertised tools", "Injected rules", "Guidance"],
          [
            ["plan", "Readonly tools only", "Denies `write`, `edit`, `bash`; external_directory and doom_loop ask", "Explore and propose a plan; do not implement or mutate files"],
            ["build", "All tools", "external_directory and doom_loop ask", "None beyond the base policy"],
          ],
        ),
        p("Toggle in the shell with `/plan`, `/build`, or `Shift+Tab`, pass `--plan`/`--build` to `nexus run`, or set the mode on a prompt over the API. A custom agent can also set its default mode."),
        h3("What plan mode still allows"),
        list([
          "Reading files and images (when the model supports vision)",
          "Listing, globbing, and grepping",
          "Spawning readonly sub-agents with `task`",
          "Asking structured questions with `question`",
          "Calling LSP, git status/diff/log, web fetch/search, and other readonly tools",
        ]),
        p("Plan mode is a capability boundary for the model, not a sandbox. It advertises only readonly tools and denies mutation at the permission gate, so a model that tries to write or shell out is refused."),
        tip("Use plan mode to inspect a large change, then switch to build with `Shift+Tab` without losing the conversation."),
      ]),

      page("steering", "Using Nexus", "Steering & turn control", "Keep typing during a turn; Nexus applies your corrections at the next safe boundary.", [
        p("A turn is a loop of provider steps. Input typed while the provider is streaming is persisted as a queued user message and only appended between provider calls, never mid-stream."),
        h3("Sending steering input"),
        p("In the shell, type in the composer and press Enter while a turn is running. Over the HTTP API, send another prompt to the same session; it returns `queued: true` when a turn is active. The queued message is announced as a `messageAdded` engine event with `queued: true`."),
        h3("Aborting"),
        p("`Ctrl+C` aborts the active turn through an AbortController and marks the session `aborted`. A second press when idle exits the shell. Over the API, `POST /api/session/:id/interrupt` aborts the turn."),
        h3("Step limits"),
        p("Each turn stops after `maxSteps` provider steps (default 50). When the limit is reached, the session status becomes `limit`, the event stream reports `stepLimit`, and the headless CLI exits with code `3`."),
        h3("Doom-loop guard"),
        p("If the model repeats the exact same tool call with the same input three times, the `doom_loop` rule applies (`ask` by default). Configure it to `allow` or `deny` under `permission`."),
        h3("History"),
        p("Submitted lines are persisted to a shell history file and recalled with Up/Down. `/new` keeps history but clears the session view."),
        raw(`{ "permission": { "doom_loop": "ask" } }`, "config excerpt"),
      ]),

      page("skills", "Using Nexus", "Skills", "Reusable instruction packs loaded into the system channel for a session.", [
        p("A skill is a directory containing `SKILL.md`. Optional YAML frontmatter supplies `name` and `description`; the body is the instruction text. Bodies are capped at 12,000 characters each in the prompt."),
        h3("Discovery roots"),
        p("Nexus scans roots in order and keeps the first match per skill id (the directory name):"),
        raw("./.agents/skills  >  ~/.agents/skills  >  ~/.claude/skills  >  ~/.cursor/skills-cursor", "skill roots"),
        h3("Shape"),
        raw(`---
name: Test Driven Development
description: Write a failing test before the implementation
---

When implementing a feature:
1. Write a focused failing test first.
2. Run it and confirm the failure reason.
3. Implement the smallest change that passes.`, ".agents/skills/tdd/SKILL.md"),
        h3("Activating"),
        list([
          "`/skill` opens a searchable picker; selecting a skill adds it to the active set.",
          "`/skill <name>` activates by id or name; `/skill clear` clears active skills.",
          "Typing `/<skill-id>` activates a matching skill directly.",
          "Active skills appear in the footer and are injected into the system channel for each turn step.",
        ]),
        p("Skills are session-scoped: `/new` clears them. Over the HTTP API, pass `skills` (the skill objects returned by `GET /api/skill`) when prompting."),
        note("Sub-agents start with no parent skills. They run with their own isolated prompt."),
      ]),

      page("commands-agents", "Using Nexus", "Custom commands & agents", "Configure reusable prompt commands and named agents in .nexus.json.", [
        p("Both live in the config file. Global `~/.nexus.json` and the nearest project `.nexus.json` merge, with project values winning."),
        h3("Commands"),
        raw(`{
  "commands": {
    "review": "Review $ARGUMENTS for bugs and missing tests",
    "release": {
      "template": "Prepare release $1",
      "description": "release checklist",
      "agent": "release",
      "model": "gpt-4o"
    }
  }
}`),
        p("`description` shows in `/help`; `agent` routes the expanded prompt through that custom agent; `model` overrides the model for that command's turn (taking precedence over the agent's model)."),
        h3("Agents"),
        raw(`{
  "agents": {
    "release": {
      "description": "Conservative release engineer",
      "mode": "plan",
      "model": "gpt-4o-mini",
      "tools": ["read", "grep", "glob", "task"],
      "prompt": "Never mutate files without explicit approval."
    }
  }
}`),
        table(
          ["Field", "Effect"],
          [
            ["`description`", "Shown in `/agent` and `GET /api/agent`"],
            ["`mode`", "Default `plan` or `build` for turns using this agent"],
            ["`model`", "Model override for turns using this agent"],
            ["`tools`", "Restricts the advertised registry to these tool names"],
            ["`prompt`", "Appended to the system channel as agent instructions"],
          ],
        ),
        p("Select an agent with `/agent` in the shell. A custom agent can also be invoked through a configured command or by passing `agent` to a prompt over the API. The agent's `model` overrides the model for those turns without changing the session's stored model."),
        note("Custom agents are layered over the permission rules. If the agent runs in `plan` mode, mutation tools stay denied even if listed in `tools`."),
      ]),

      page("theme", "Using Nexus", "Terminal UI & themes", "The TUI paints foreground roles only and adapts to your terminal color depth.", [
        p("The shell never paints a background, so it inherits your terminal's background. It selects one of two palettes based on `COLORTERM` and stdout color support."),
        table(
          ["Role", "Truecolor", "ANSI fallback"],
          [
            ["text", "`#F4EDE0` ivory", "white"],
            ["muted", "`#B9A5BD` muted purple", "gray"],
            ["accent", "`#E0A526` saffron", "yellow"],
            ["tool", "`#C9A9D0` light purple", "magenta"],
            ["error", "`#FF6B6B` red", "red"],
          ],
        ),
        p("Truecolor is used when `COLORTERM` contains `truecolor` or `24bit` and stdout advertises 24-bit color. Otherwise the ANSI names are used."),
        p("The palette mirrors the website's Modern Hellenic tokens where a role exists; `tool` and `error` are terminal-only additions that clear WCAG AA on common dark terminals."),
        h3("No configurable theme yet"),
        p("There is no theme file or status-line format setting in this version. Set terminal colors in your emulator; Nexus keeps using the roles above."),
      ]),
    ],
  },

  {
    title: "Sessions",
    pages: [
      page("sessions", "Sessions", "Sessions", "Every turn is stored locally in SQLite as typed parts that can be resumed, reverted, forked, and exported.", [
        p("Sessions live in `~/.nexus/nexus.db` (override with `NEXUS_DB`). Each session records its cwd, model, provider, title, status, usage counters, and timestamps."),
        h3("Part types"),
        table(
          ["Part", "Meaning"],
          [
            ["`text`", "User or assistant text content"],
            ["`tool_call`", "An assistant request to run a named tool with an input object"],
            ["`tool_result`", "The output or error returned by a tool call"],
            ["`compaction`", "A synthetic summary replacing older history"],
          ],
        ),
        p("Stored messages keep a provider-ready projection so replay is exact. Status is one of `running`, `done`, `aborted`, `error`, or `limit`."),
        h3("From the CLI"),
        sh("nexus resume 5467a7c8-..."),
        sh("nexus resume <id> --model gpt-4o --yes"),
        h3("In the shell"),
        p("`/resume` lists sessions newest-first with title, model, and creation time. Selecting one loads its messages and model into the view. `/new` clears the view and starts a new session id on the next prompt."),
        h3("Over the API"),
        table(
          ["Route", "Purpose"],
          [
            ["`GET /api/session`", "List sessions (`search`, `limit` query params)"],
            ["`POST /api/session`", "Create a session with `cwd`, `model`, `provider`, `title`"],
            ["`GET /api/session/:id`", "Session view with status, title, usage, and model info"],
            ["`GET /api/session/:id/message`", "Messages with stable ids"],
            ["`PATCH /api/session/:id`", "Rename or change model/provider"],
            ["`DELETE /api/session/:id`", "Remove a session"],
          ],
        ),
        note("At server boot, sessions left in `running` are marked `aborted` so the list reflects reality."),
        tip("`nexus export <id> --format markdown` gives a readable transcript; JSON is the round-trip format."),
      ]),

      page("forks", "Sessions", "Fork, revert & export", "Branch, roll back, and move sessions without losing history.", [
        sh(`nexus export <id>                        # JSON to stdout (round-trip)
nexus export <id> --format markdown      # human-readable transcript
nexus export <id> --out session.json     # write to a file
nexus import session.json                # idempotent: existing ids are skipped`),
        p("Exports include session metadata, status, token counters, messages with ids, and documents such as snapshots. `import` validates the shape and skips ids that already exist."),
        h3("Revert"),
        sh("nexus revert <id> [--at <message-id>]"),
        p("Revert removes the boundary message and everything after it, marks the session `done`, and records a `sessionReverted` event. Without `--at`, it drops the most recent user message and everything after it."),
        h3("Fork"),
        sh("nexus fork <id> [--at <message-id>] [--title <title>]"),
        p("With `--at`, fork keeps everything before that message; without it, the whole history. The fork records `parentId` (and `forkBoundary` when given) and appends a `sessionForked` event to the new session."),
        h3("Sub-agent sessions"),
        p("Each `task` call persists its work as a child session with `parentId` set to the parent and a title starting with `task:`. Child sessions are inspectable and resumable on their own."),
        h3("Over the API"),
        table(
          ["Route", "Equivalent"],
          [
            ["`POST /api/session/:id/revert`", "Revert to a message boundary"],
            ["`POST /api/session/:id/fork`", "Fork with optional `messageID` and `title`"],
            ["`GET /api/session/:id/export`", "Export the round-trip document"],
            ["`POST /api/session/import`", "Import an export document"],
          ],
        ),
      ]),

      page("context", "Sessions", "Context & compaction", "How Nexus budgets context, truncates tool output, and compacts long sessions.", [
        h3("Token estimate"),
        p("The estimator starts at a deliberately conservative 4 characters per token. When a provider reports actual prompt tokens, the ratio is blended 70/30 toward observation and clamped between 1.5 and 8 chars/token. The estimate is session-local."),
        h3("Per-tool prompt budgets"),
        table(
          ["Tool", "Budget (tokens)"],
          [
            ["read", "8,000"],
            ["grep", "4,000"],
            ["glob", "2,000"],
            ["list", "4,000"],
            ["bash", "6,000"],
            ["task", "6,000"],
            ["apply_patch", "2,000"],
            ["default", "4,000"],
          ],
        ),
        p("Truncation is applied only when building the provider prompt. Durable messages keep the full result, so `nexus export` and resumed sessions are lossless."),
        h3("Compaction"),
        p("Before each provider step, Nexus checks prompt usage against the model's context window. When it crosses `compactThreshold` (default `0.8`), the compact model summarizes the older head into a `[prior context]` message and keeps the recent tail (`keepRecent`, default 6)."),
        p("The split is pairing-safe: it keeps the active user request, never starts the tail with a tool result, and moves the boundary back if an assistant tool call would be orphaned from its result."),
        list([
          "`compactModel` chooses the summarizer; defaults to the smallest suggested model for the active preset.",
          "`compactThreshold` accepts 0 to 1; lower compacts earlier.",
          "The summary prompt preserves paths, line numbers, errors, and open TODOs.",
          "Only the synthetic summary is persisted; the original head is not re-appended.",
        ]),
        raw(`{
  "compactModel": "gpt-4o-mini",
  "compactThreshold": 0.8
}`),
        p("Context usage (`used`, `limit`, `pct`) is emitted as `contextUpdate` events during a turn. Token and cost counters, plus the model catalog entry, are returned by `GET /api/session/:id/usage`."),
        tip("Long sessions can also be forked at a boundary to start clean without compaction."),
      ]),

      page("instructions", "Sessions", "Instructions & memory", "Layered AGENTS.md discovery, imports, remote instructions, and how they differ from skills.", [
        p("Instructions are durable project context included in the system channel on every turn step. They are discovered automatically and can be extended from config."),
        h3("Discovery order"),
        p("Global files load first, then project files from the repository root toward the working directory, so nearer files appear later and win:"),
        raw(`~/.nexus/AGENTS.md
~/.agents/AGENTS.md
<repo root>/AGENTS.md
... each directory toward cwd ...
<cwd>/AGENTS.md
<cwd>/.nexus/AGENTS.md`, "order"),
        p("Configured `instructions` entries load after local files. Relative paths resolve from the config file that declared them; `http(s)` URLs are fetched with a 5-second timeout. `@path` on its own line imports another file recursively with cycle detection."),
        h3("Limits"),
        table(
          ["Limit", "Value"],
          [
            ["Max single file", "64 KB"],
            ["Max files", "40"],
            ["Max total", "96 KB"],
            ["Max import depth", "8"],
            ["Remote timeout", "5 seconds"],
          ],
        ),
        p("A remote failure never blocks a turn; it is skipped. URLs go through the SSRF guard, so loopback, private, and metadata hosts are rejected."),
        raw(`{
  "instructions": ["docs/STYLE.md", "https://example.com/shared.md"]
}`),
        h3("Instructions vs skills"),
        table(
          ["", "Instructions", "Skills"],
          [
            ["Scope", "Always on for the session", "Activated explicitly per session"],
            ["Source", "AGENTS.md, config paths/URLs", "`SKILL.md` in skill roots"],
            ["Content", "Project conventions and rules", "Reusable playbooks, capped at 12k chars each"],
            ["Sub-agents", "Rediscovered for each child cwd", "Not inherited by child sub-agents"],
          ],
        ),
      ]),
    ],
  },

  {
    title: "Providers & models",
    pages: [
      page("providers", "Providers & models", "Providers", "Point Nexus at one of 13 presets or any OpenAI-compatible endpoint.", [
        p("A preset owns its adapter, endpoint, suggested models, and accepted environment keys. Selecting a preset also picks its adapter; a known preset cannot be pointed at another provider's endpoint, so keys never cross providers."),
        table(
          ["Preset", "Adapter", "Base URL", "Env keys"],
          [
            ["anthropic", "anthropic", "Anthropic API", "`ANTHROPIC_API_KEY`"],
            ["openai", "openai-compatible", "`https://api.openai.com/v1`", "`OPENAI_API_KEY`"],
            ["openai-responses", "openai-responses", "`https://api.openai.com/v1`", "`OPENAI_API_KEY`"],
            ["gemini", "gemini", "`https://generativelanguage.googleapis.com/v1beta`", "`GEMINI_API_KEY`, `GOOGLE_API_KEY`"],
            ["azure", "azure", "your deployment", "`AZURE_OPENAI_API_KEY`"],
            ["openrouter", "openai-compatible", "`https://openrouter.ai/api/v1`", "`OPENROUTER_API_KEY`"],
            ["groq", "openai-compatible", "`https://api.groq.com/openai/v1`", "`GROQ_API_KEY`"],
            ["deepseek", "openai-compatible", "`https://api.deepseek.com/v1`", "`DEEPSEEK_API_KEY`"],
            ["xai", "openai-compatible", "`https://api.x.ai/v1`", "`XAI_API_KEY`"],
            ["mistral", "openai-compatible", "`https://api.mistral.ai/v1`", "`MISTRAL_API_KEY`"],
            ["cohere", "openai-compatible", "`https://api.cohere.ai/compatibility/v1`", "`COHERE_API_KEY`"],
            ["commandcode", "openai-compatible", "`https://api.commandcode.ai/provider/v1`", "`CMD_API_KEY`"],
            ["ollama", "openai-compatible", "`http://127.0.0.1:11434/v1`", "none"],
          ],
        ),
        h3("Suggested models"),
        table(
          ["Preset", "Suggested models"],
          [
            ["anthropic", "claude-sonnet-4-20250514, claude-opus-4-20250514, claude-3-5-haiku-latest"],
            ["openai", "gpt-4o, gpt-4o-mini, o3-mini"],
            ["openai-responses", "gpt-4.1, o3, o4-mini"],
            ["gemini", "gemini-2.5-flash, gemini-2.5-flash-lite, gemini-3.5-flash"],
            ["azure", "gpt-4o, gpt-4o-mini"],
            ["openrouter", "anthropic/claude-sonnet-4, openai/gpt-4o, google/gemini-2.5-flash"],
            ["groq", "llama-3.3-70b-versatile, llama-3.1-8b-instant"],
            ["deepseek", "deepseek-chat, deepseek-reasoner"],
            ["xai", "grok-4"],
            ["mistral", "mistral-large-latest"],
            ["cohere", "command-r-plus"],
            ["commandcode", "deepseek/deepseek-v4.1-flash, moonshotai/Kimi-K3, gpt-6.1-sol"],
            ["ollama", "llama3.2, qwen2.5-coder, deepseek-r1"],
          ],
        ),
        h3("Adapters"),
        list([
          "`anthropic`: Anthropic Messages API with streaming tool use.",
          "`openai-compatible`: Chat Completions wire used by most presets and custom endpoints.",
          "`openai-responses`: OpenAI Responses API.",
          "`gemini`: Google Generative Language API.",
          "`azure`: Azure OpenAI deployments with `api-version` and the `api-key` header.",
        ]),
        p("Command Code routes Claude models over the Anthropic wire even though the preset adapter is `openai-compatible`."),
        note("The `mock` provider needs no key and is useful for tests and offline demos."),
        cards([
          { title: "Models & catalog", href: "/docs/models", text: "Capabilities, context, and pricing." },
          { title: "Custom & local models", href: "/docs/custom-models", text: "Custom base URLs, Azure, and Ollama." },
          { title: "Credentials & secrets", href: "/docs/credentials", text: "Environment keys and the credentials file." },
          { title: "Settings", href: "/docs/settings", text: "Config fields and defaults." },
        ]),
      ]),

      page("models", "Providers & models", "Models & catalog", "Model capability checks come from a pinned catalog, not name heuristics; unknown ids fall back to a conservative entry.", [
        p("The catalog records context window, max output, tool support, vision, reasoning, caching, and cost. `getModelInfo` matches exact ids, optional provider prefixes, and longest snapshot substrings; unknown models get 128k context, 8,192 max output, tools on, and no vision."),
        table(
          ["Model", "Context", "Max out", "Vision", "Reasoning", "Cost in/out per 1M"],
          [
            ["claude-sonnet-4-20250514", "200k", "64k", "yes", "yes", "$3 / $15"],
            ["claude-opus-4-20250514", "200k", "32k", "yes", "yes", "$15 / $75"],
            ["claude-3-5-haiku-latest", "200k", "8k", "yes", "no", "$0.80 / $4"],
            ["gpt-4o", "128k", "16k", "yes", "no", "$2.50 / $10"],
            ["gpt-4o-mini", "128k", "16k", "yes", "no", "$0.15 / $0.60"],
            ["o3-mini", "200k", "100k", "no", "yes", "$1.10 / $4.40"],
            ["gemini-2.5-flash", "1M", "65k", "yes", "yes", "$0.30 / $2.50"],
            ["gemini-2.5-flash-lite", "1M", "65k", "yes", "yes", "$0 / $0"],
            ["gemini-3.5-flash", "1M", "65k", "yes", "yes", "$0 / $0"],
            ["deepseek-chat", "128k", "8k", "no", "no", "$0.27 / $1.10"],
            ["deepseek-reasoner", "128k", "8k", "no", "yes", "$0.55 / $2.19"],
            ["llama-3.3-70b-versatile", "128k", "32k", "no", "no", "$0.59 / $0.79"],
            ["llama-3.1-8b-instant", "128k", "8k", "no", "no", "$0.05 / $0.08"],
            ["mistral-large-latest", "128k", "8k", "no", "no", "$2 / $6"],
            ["grok-4", "256k", "64k", "yes", "yes", "$3 / $15"],
            ["command-r-plus", "128k", "4k", "no", "no", "$2.50 / $10"],
            ["deepseek-v4.1-flash", "1M", "384k", "yes", "yes", "$0.15 / $0.60"],
            ["kimi-k3", "1M", "131k", "yes", "yes", "$3 / $15"],
            ["gpt-6.1-sol", "1.05M", "128k", "yes", "yes", "$2 / $10"],
          ],
        ),
        h3("Choosing models"),
        list([
          "The active model comes from `--model`, `NEXUS_MODEL`, the config `model`, or a provider default.",
          "`compactModel` chooses the summarizer used for context compaction; defaults to the smallest suggested model for the active preset.",
          "`titleModel` chooses the session-title model; defaults to `compactModel`.",
          "Set `autoTitle: false` to skip LLM titles and keep local first-line titles.",
        ]),
        h3("Vision and limits"),
        p("`read` returns images as image parts only when the catalog entry supports vision. Anthropic requests cap `maxTokens` at `min(maxOutput, 8192)` because the API requires an output limit."),
        p("`GET /api/model` returns the catalog; `GET /api/model/default` returns the catalog entry for the configured model, or `null` when no model is set."),
        warn("Models not in the catalog are treated as non-vision with a conservative context window. Update the catalog or use a matching id if you adopt a new model."),
      ]),

      page("usage", "Providers & models", "Usage & cost", "Every session exposes token, cache, reasoning, and cost counters.", [
        p("Provider usage is the ground truth for each step. When a provider omits usage, Nexus estimates input/output tokens from the calibrated context estimator and marks the `usage` event with `estimated: true`."),
        table(
          ["Counter", "Meaning"],
          [
            ["inputTokens", "Total prompt tokens, including cache reads and writes"],
            ["outputTokens", "Streamed response tokens"],
            ["reasoningTokens", "Reasoning tokens reported by the provider"],
            ["cacheReadTokens", "Prompt tokens served from provider cache"],
            ["cacheWriteTokens", "Prompt tokens written to provider cache"],
            ["cost", "Estimated USD cost accumulated for the session"],
          ],
        ),
        h3("Cost estimate"),
        p("Costs use the catalog price per million tokens. Cache reads bill at 10% of input price; cache writes at 125%. Unpriced or unknown models report $0 rather than guessing."),
        raw("cost = (input * priceIn + cacheRead * priceIn * 0.10 + cacheWrite * priceIn * 1.25 + output * priceOut) / 1,000,000", "formula"),
        p("Counters are persisted on the session and returned by `GET /api/session/:id` and `GET /api/session/:id/usage` alongside the matching catalog entry."),
        h3("Events"),
        p("Each provider step emits a `usage` event with the step's usage and cost. The TUI shows live usage in the session view; headless NDJSON output includes the same events."),
        tip("Use a cheap `compactModel` and lower `compactThreshold` to reduce cost on long sessions."),
      ]),

      page("custom-models", "Providers & models", "Custom & local models", "Run any OpenAI-compatible endpoint or a local Ollama model.", [
        h3("Custom endpoint"),
        p("In the shell, run `/key`, choose `Other`, and enter a preset id, base URL, and API key. Nexus verifies the key before saving the preset, provider, and base URL to config."),
        raw(`{
  "provider": "openai-compatible",
  "preset": "my-gateway",
  "baseUrl": "https://gateway.example.com/v1",
  "model": "my-model"
}`),
        p("A custom preset needs its own key in the credentials file under its id, or an environment variable named after the id: `<ID>_API_KEY` (non-alphanumerics become underscores). It never inherits a known provider's key."),
        raw(`{
  "my-gateway": { "apiKey": "sk-...", "baseUrl": "https://gateway.example.com/v1" }
}`, "~/.nexus/credentials.json"),
        h3("Azure OpenAI"),
        p("Set `preset: azure`, a key (`AZURE_OPENAI_API_KEY`), and inspect `baseUrl` from `AZURE_OPENAI_ENDPOINT` or `NEXUS_BASE_URL`. If the base URL already contains `/deployments/`, Nexus appends `/chat/completions`; otherwise it builds `/openai/deployments/<model>/chat/completions`. `AZURE_OPENAI_API_VERSION` defaults to `2024-10-21`."),
        h3("Ollama"),
        p("The `ollama` preset uses `http://127.0.0.1:11434/v1` and requires no key. Pull a model first:"),
        sh(`ollama serve
ollama pull llama3.2
nexus run "explain this repo" --model llama3.2`),
        p("`/model` offers `llama3.2`, `qwen2.5-coder`, and `deepseek-r1` as suggestions for Ollama."),
        note("Custom base URLs still use the same provider adapter; only OpenAI-compatible chat endpoints are supported for custom presets in this version."),
      ]),
    ],
  },

  {
    title: "Tools",
    pages: [
      page("files", "Tools", "Files & shell", "File and shell tools are the core of the toolbelt. Prefer them over running raw shell for file work.", [
        table(
          ["Tool", "Readonly", "Input", "Notes"],
          [
            ["read", "yes", "`{ path, offset?, limit? }`", "Line-windowed; images for vision models; emit N parallel reads for N files"],
            ["list", "yes", "`{ path?, includeHidden? }`", "Directory listing; gitignore-aware inside a repo"],
            ["glob", "yes", "`{ pattern, includeHidden? }`", "Git-tracked file set; .gitignore applies"],
            ["grep", "yes", "`{ pattern, path?, glob?, includeHidden? }`", "Regex via ripgrep when available; 200 match cap"],
            ["write", "no", "`{ path, content }`", "Atomic overwrite with snapshot and stale-read check"],
            ["edit", "no", "`{ path, oldString, newString, replaceAll? }`", "Exact replacement; fails if absent, ambiguous, or stale"],
            ["bash", "no", "`{ command, timeoutMs? }`", "Persistent PTY; cwd and environment survive"],
          ],
        ),
        h3("Behavior you can rely on"),
        list([
          "`read` before editing: mutations check the file has not changed since it was last read and fail with a stale error otherwise.",
          "`write` and `edit` take a durable snapshot before changing a file, so `undo` can restore it.",
          "`read` rejects a batched `_raw` input; emit one call per path instead.",
          "`bash` defaults to a 30-second timeout and returns stdout/stderr on non-zero exit.",
          "Results are capped in characters before they reach the model: most file/shell tools truncate at 8k (`read`, `list`, `glob`, `grep`, `bash`), `git_*` at 16k, `lsp` at 12k, and `webfetch` at 32k. The turn loop also enforces each tool's `outputLimit` and marks where output was truncated.",
        ]),
        h3("Gitignore consistency"),
        p("Inside a git repository, `list`, `glob`, and `grep` operate on the tracked/untracked file set so the model sees one consistent view. Outside a repository, `glob` uses fast-glob with standard ignores (`node_modules`, `.git`, `.next`, `dist`)."),
        tip("Parallelize independent reads and searches: emit one `read` per file rather than a single batched call."),
      ]),

      page("editing", "Tools", "Editing & patches", "Exact edits, multi-file patches, snapshots, and after-edit hooks.", [
        table(
          ["Tool", "Purpose"],
          [
            ["`edit`", "Replace one exact string, or all occurrences with `replaceAll: true`"],
            ["`write`", "Create or fully overwrite a file"],
            ["`apply_patch`", "Apply a multi-file add/update/move/delete patch"],
            ["`undo`", "Revert the most recent snapshot, or a specific `snapshotId`"],
            ["`snapshots`", "`{ action: 'list' | 'restore', id? }` for durable file snapshots"],
          ],
        ),
        p("`apply_patch` takes `{ patchText }` with `*** Add File:`, `*** Update File:`, `*** Move to:`, and `*** Delete File:` blocks wrapped in `*** Begin Patch` / `*** End Patch`. Paths and existence are validated before the first write, and each file is written atomically with a snapshot."),
        h3("Safety checks"),
        list([
          "`edit` rejects an empty `oldString`, identical old/new strings, a missing match, or an ambiguous match without `replaceAll`.",
          "Both `write` and `edit` remember what was read and fail if the file changed on disk since then.",
          "Mutations run under a per-file lock and write atomically.",
          "A snapshot is recorded before mutation with a label such as `edit src/app.ts`.",
        ]),
        h3("Formatters and diagnostics"),
        p("If `formatters` or `diagnostics` are configured, they run after successful edits and their output is appended to the tool result so the model sees failures immediately. Configure them as command hooks; see Formatters & diagnostics."),
        raw(`{
  "formatters": {
    "prettier": { "command": "npx prettier --write", "extensions": [".ts", ".tsx", ".json"] }
  },
  "diagnostics": {
    "tsc": { "command": "npx tsc --noEmit --pretty false" }
  }
}`),
        note("Snapshots are stored as session documents, so they travel with `nexus export` and can be listed or restored later."),
      ]),

      page("code-intelligence", "Tools", "Code intelligence", "Language-server navigation through a configurable LSP pool.", [
        p("Nexus does not bundle a language server. Configure one or more under `lsp` in `.nexus.json`; the `lsp` tool starts a server on demand and routes queries by file extension."),
        raw(`{
  "lsp": {
    "typescript": {
      "command": "typescript-language-server",
      "args": ["--stdio"],
      "extensions": [".ts", ".tsx", ".js", ".jsx"],
      "root": "."
    }
  }
}`),
        table(
          ["Config field", "Meaning"],
          [
            ["`command`", "String or array; combined with `args`"],
            ["`args`", "Arguments passed to the server"],
            ["`env`", "Extra environment variables"],
            ["`root`", "Workspace root; defaults to cwd"],
            ["`extensions`", "File extensions this server handles"],
            ["`languageId`", "Override the LSP `languageId` (auto-detected by extension by default)"],
          ],
        ),
        h3("Operations"),
        table(
          ["`operation`", "LSP request"],
          [
            ["`definition` / `goToDefinition`", "`textDocument/definition`"],
            ["`implementation` / `goToImplementation`", "`textDocument/implementation`"],
            ["`references` / `findReferences`", "`textDocument/references`"],
            ["`hover`", "`textDocument/hover`"],
            ["`documentSymbol`", "`textDocument/documentSymbol`"],
            ["`workspaceSymbol`", "`workspace/symbol` (uses `query`)"],
          ],
        ),
        p("Input is `{ operation, file?, line?, character?, query? }`; lines and characters are 1-based in tool input. Results are returned as `path:line:column` or symbol lists. Servers initialize lazily and time out after 15 seconds per request."),
        p("Common language ids are mapped for TypeScript, JavaScript, Python, Go, Rust, Java, C/C++, C#, Ruby, PHP, Lua, shell, Markdown, HTML, CSS, Vue, and Svelte."),
        note("In plan mode the `lsp` tool is readonly and remains available. Mutating via language servers is not exposed."),
      ]),

      page("web", "Tools", "Web tools", "Fetch readable text and search the web, with SSRF guards on every hop.", [
        table(
          ["Tool", "Readonly", "Input"],
          [
            ["`webfetch`", "yes", "`{ url, format?: 'text' | 'html' }`"],
            ["`websearch`", "yes", "`{ query, limit? }` (1–10 results)"],
          ],
        ),
        h3("webfetch"),
        p("Fetches a URL with a 20-second timeout and a Nexus user agent. HTML is stripped to readable text by default; pass `format: 'html'` to get raw HTML. Output is capped at 32k chars. Every redirect hop is validated."),
        h3("websearch"),
        p("Uses the Brave Search API when `BRAVE_SEARCH_API_KEY` is set; otherwise falls back to DuckDuckGo HTML. Results include title, URL, and description, capped at 8k chars."),
        sh(`BRAVE_SEARCH_API_KEY=... nexus run "find the latest release notes"`),
        h3("SSRF protection"),
        p("`assertSafeHttpUrl` and `safeFetch` refuse non-http(s) URLs, loopback and private IP ranges (RFC1918, CGNAT, link-local, unique-local IPv6), and metadata/blocked hostnames such as `localhost`, `metadata.google.internal`, `.internal`, and `.local`. Redirects are re-validated up to 3 hops."),
        warn("These guards block prompt-injected fetches to internal networks. They do not make arbitrary public content trustworthy; treat fetched text as untrusted input."),
        cards([
          { title: "Security guards", href: "/docs/security", text: "All guards and their limits." },
          { title: "Approvals", href: "/docs/approvals", text: "How tool calls are gated." },
        ]),
      ]),

      page("git", "Tools", "Git & worktrees", "Read-only git inspections and isolated worktrees on their own branches.", [
        table(
          ["Tool", "Readonly", "Input"],
          [
            ["`git_status`", "yes", "`{}` — `git status --short --branch`"],
            ["`git_diff`", "yes", "`{ staged?, path? }`"],
            ["`git_log`", "yes", "`{ limit?, path? }` (1–200, default 20)"],
          ],
        ),
        p("Git tools call `git` with `--no-pager` in the session cwd and cap output at 16k chars. They do not commit or push; use `bash` for other git operations, which goes through the permission gate."),
        h3("Worktrees"),
        table(
          ["Tool", "Input", "Behavior"],
          [
            ["`worktree_create`", "`{ name?, branch?, from?, directory? }`", "Creates a worktree on a new branch (default `nexus/<name>`) and reports the created directory and branch"],
            ["`worktree_list`", "`{}`", "Lists worktrees from `git worktree list --porcelain`"],
            ["`worktree_remove`", "`{ directory, force? }`", "Removes a worktree, prunes, and refuses the main worktree"],
          ],
        ),
        p("By default a worktree lives under `~/.nexus/worktrees/<repo>/<name>`. Created worktrees are recorded in the durable `worktrees` table; names are slugged and made unique against existing directories and `nexus/<name>` branches."),
        p("Run a second Nexus session in the worktree directory to keep parallel changes isolated. `worktree_create` and `worktree_remove` check paths through the permission gate like other mutating tools."),
        tip("Worktrees are the safest way to let parallel agents edit the same repository without stepping on each other."),
      ]),

      page("jobs", "Tools", "Background jobs & inbox", "Background processes that outlive a single tool call and deliver results to the session inbox.", [
        table(
          ["Tool", "Readonly", "Input"],
          [
            ["`job_start`", "no", "`{ command, cwd? }`"],
            ["`job_status`", "yes", "`{ id }`"],
            ["`job_list`", "yes", "`{}`"],
            ["`job_kill`", "no", "`{ id }`"],
            ["`inbox`", "yes", "`{}`"],
          ],
        ),
        p("`job_start` spawns `bash -lc <command>` without blocking the turn. Output is retained (up to 200k chars in memory) and persisted on exit. When a job finishes, Nexus writes an inbox item with status, exit code, and up to 20k chars of output."),
        p("Jobs are keyed by session id and stored in SQLite, so they remain inspectable after a restart. `job_status` returns live output while running; `inbox` lists completed work for the session."),
        raw(`{ "command": "npm run dev", "cwd": "." }`, "job_start input example"),
        note("Use `job_start` for servers and watchers. A normal `bash` call blocks the turn until the command exits or its timeout fires."),
        tip("Kill stray jobs with `job_kill` before ending a session; the runtime also terminates running jobs on close."),
      ]),

      page("subagents", "Tools", "Subagents", "Dispatch parallel research agents that run read-only and report back with citations.", [
        p("The `task` tool spawns a child Turn with its own prompt and a persisted child session. Emit multiple `task` calls in one step to run independent explorations concurrently."),
        table(
          ["Input", "Meaning"],
          [
            ["`prompt`", "The question or task for the sub-agent"],
            ["`subagent_type`", "`explore` or `plan`; both default to plan mode"],
            ["`mode`", "Explicit `plan` or `build`; plan is the safe default"],
          ],
        ),
        h3("Limits and isolation"),
        list([
          "Child turns cap at 15 steps by default and return an error if the limit is hit.",
          "Nesting is capped at depth 3; a child at the limit cannot spawn another.",
          "Plan/explore children receive only readonly tools (plus `task`), so they cannot mutate files.",
          "Child sessions record `parentId` and a `task:` title; the final output includes the child session id.",
          "Aborting the parent aborts the child through the shared signal.",
        ]),
        h3("Explore prompt"),
        p("An `explore` sub-agent is instructed to research thoroughly, avoid mutations, and return a concise summary with `file:line` citations. Its output combines the final message and a capped list of tool results."),
        sh(`nexus run "find where permissions are enforced and list the files" --plan`),
        note("Sub-agents do not inherit parent skills or the parent conversation. Put shared conventions in AGENTS.md so children discover them too."),
      ]),

      page("mcp", "Tools", "MCP servers", "Connect Model Context Protocol servers over stdio, HTTP, or SSE.", [
        p("Configure servers under `mcp` in `.nexus.json`. Each server is identified by its key and can be disabled with `enabled: false`."),
        raw(`{
  "mcp": {
    "filesystem": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "."]
    },
    "remote": {
      "type": "http",
      "url": "https://mcp.example.com/mcp",
      "headers": { "authorization": "Bearer ..." }
    }
  }
}`),
        table(
          ["Transport", "Config"],
          [
            ["`stdio` / `local`", "`command` (string or array) and `args`; optional `cwd`, `env`"],
            ["`http`", "`url` and optional `headers`; session id is carried via `Mcp-Session-Id`"],
            ["`sse`", "`url` and optional `headers`; endpoint is announced by the server"],
            ["default", "`url` → http, otherwise stdio"],
          ],
        ),
        p("On startup Nexus connects enabled servers with a 10-second cap so a slow server never blocks the first turn. Discovered tools are registered as `mcp_<server>_<tool>` (non-alphanumerics become underscores) and marked non-readonly, so they pass through the permission gate."),
        p("Servers can also expose resources and prompts; the manager lists both, and the HTTP API exposes `GET /api/mcp`, `GET /api/mcp/resource`, and `GET /api/mcp/resource/:server` for resources."),
        note("A broken server is skipped and its error is kept in status; one bad MCP config never removes the built-in tools."),
        tip("Inspect servers with `GET /api/mcp`; connect or disconnect one with `POST /api/experimental/mcp/:server/connect` and `/disconnect`."),
      ]),

      page("tools", "Tools", "Built-in tools reference", "All 28 tools registered by defaultTools() and whether they are readonly.", [
        p("Readonly tools are auto-allowed by default and are the only tools advertised in plan mode. Mutating tools go through the permission gate unless a rule allows them."),
        table(
          ["Tool", "Readonly", "Input", "Description"],
          [
            ["read", "yes", "`{ path, offset?, limit? }`", "Read a file (line-windowed); images returned for vision models"],
            ["write", "no", "`{ path, content }`", "Create or atomically overwrite a file"],
            ["edit", "no", "`{ path, oldString, newString, replaceAll? }`", "Exact-string replacement"],
            ["bash", "no", "`{ command, timeoutMs? }`", "Run a shell command in a persistent PTY"],
            ["glob", "yes", "`{ pattern, includeHidden? }`", "Find files by glob (gitignore-aware)"],
            ["grep", "yes", "`{ pattern, path?, glob?, includeHidden? }`", "Regex search via ripgrep"],
            ["list", "yes", "`{ path?, includeHidden? }`", "List a directory"],
            ["apply_patch", "no", "`{ patchText }`", "Multi-file add/update/move/delete patch"],
            ["undo", "no", "`{ snapshotId? }`", "Revert the most recent snapshot or a specific one"],
            ["snapshots", "no", "`{ action: 'list' | 'restore', id? }`", "List or restore durable file snapshots"],
            ["todowrite", "no", "`{ todos?, merge?, action? }`", "Manage a durable, restart-surviving todo list"],
            ["todoread", "yes", "`{}`", "Read the durable todo list"],
            ["question", "yes", "`{ questions: [{ header, question, options }] }`", "Ask structured questions and block until answered"],
            ["lsp", "yes", "`{ operation, file?, line?, character?, query? }`", "Language-server navigation and symbols"],
            ["task", "yes", "`{ prompt, subagent_type?, mode? }`", "Spawn a parallel readonly sub-agent"],
            ["job_start", "no", "`{ command, cwd? }`", "Start a background job"],
            ["job_status", "yes", "`{ id }`", "Read one background job"],
            ["job_list", "yes", "`{}`", "List jobs for this session"],
            ["job_kill", "no", "`{ id }`", "Stop a running job"],
            ["inbox", "yes", "`{}`", "Read completed background results"],
            ["worktree_create", "no", "`{ name?, branch?, from?, directory? }`", "Create an isolated git worktree"],
            ["worktree_list", "yes", "`{}`", "List git worktrees"],
            ["worktree_remove", "no", "`{ directory, force? }`", "Remove a worktree"],
            ["webfetch", "yes", "`{ url, format? }`", "Fetch a URL as text or HTML"],
            ["websearch", "yes", "`{ query, limit? }`", "Web search via Brave or DuckDuckGo"],
            ["git_status", "yes", "`{}`", "Working tree and branch status"],
            ["git_diff", "yes", "`{ staged?, path? }`", "Unstaged or staged changes"],
            ["git_log", "yes", "`{ limit?, path? }`", "Recent commits"],
          ],
        ),
        p("MCP tools are added dynamically alongside these. Custom agents and plugins can add, wrap, or hide tools."),
        tip("Parallelize: emit N `read`, `grep`, `glob`, `list`, or `task` calls in one step for independent work."),
      ]),
    ],
  },

  {
    title: "Safety",
    pages: [
      page("approvals", "Safety", "Approvals & permissions", "One permission gate decides allow, deny, or ask for every tool call, and every decision is auditable.", [
        h3("Defaults"),
        list([
          "Readonly tools are allowed.",
          "Safe read-only `bash` commands inside the session cwd are allowed (for example `ls`, `cat`, `grep`, `rg`, `find`, `git status/diff/log`, `pwd`, `wc`).",
          "Mutating or ambiguous `bash`, and paths outside cwd, ask.",
          "Reading protected secret files such as `.env` is denied (`.env.example` is allowed).",
          "Plan mode denies `write`, `edit`, and `bash`.",
          "Three identical tool calls in a row trigger `doom_loop` (ask by default).",
        ]),
        h3("Config rules"),
        raw(`{
  "permission": {
    "allowTools": ["bash"],
    "denyTools": ["worktree_remove"],
    "askTools": ["apply_patch"],
    "bash": { "git *": "allow", "rm *": "deny" },
    "edit": { "src/**": "allow", "secrets/**": "deny" },
    "external_directory": "ask",
    "doom_loop": "ask"
  }
}`),
        table(
          ["Rule", "Effect"],
          [
            ["`allowTools` / `denyTools` / `askTools`", "Hard lists checked first"],
            ["`denyPatterns`", "Regular expressions matched against the call reason"],
            ["Per-tool keys", "A string action or a `{ pattern: action }` map; wildcard patterns use `*` and `?`; last match wins"],
            ["`edit`", "Also covers `write` and `apply_patch` when they have no direct entry"],
            ["`external_directory`", "Action for paths outside the session cwd (default `ask`)"],
            ["`doom_loop`", "Action when the exact same tool call repeats 3 times"],
            ["Tool wildcard keys", "Names like `mymcp_*` map to an action"],
          ],
        ),
        h3("Saved grants and audit"),
        p("In the TUI, `always` saves a project-scoped allow rule for that tool and target. Saved grants are checked before policy. Decisions are written to the `permission_audit` table with tool, input, action, and source (`rule`, `saved`, `user`, `remembered`, or `policy`)."),
        h3("Unattended boundary"),
        p("With `--yes` or a non-TTY stdout, asks resolve from `autoApprove`. If `workspaceBoundary` is true (the default), an outside-cwd call is denied unless `external_directory` is explicitly `allow`. Set `workspaceBoundary: false` to permit outside access in unattended runs."),
        warn("The gate is policy, not an OS sandbox. An allowed `bash` command runs with your user's full permissions."),
        cards([
          { title: "Security guards", href: "/docs/security", text: "SSRF, host allowlist, workspace boundary." },
          { title: "Credentials & secrets", href: "/docs/credentials", text: "Where keys live and how they resolve." },
          { title: "Plan & build modes", href: "/docs/modes", text: "Readonly by construction." },
        ]),
      ]),

      page("credentials", "Safety", "Credentials & secrets", "Bring your own key. Environment variables win, the credentials file is secondary, and keys never cross providers.", [
        h3("Resolution order"),
        p("For the active preset, Nexus checks each of its env keys in order, then the matching entry in `~/.nexus/credentials.json`. If a preset requires a key and neither is present, `/key` (or startup in the shell) prompts for one."),
        table(
          ["Preset", "Env keys"],
          [
            ["anthropic", "`ANTHROPIC_API_KEY`"],
            ["openai / openai-responses", "`OPENAI_API_KEY`"],
            ["gemini", "`GEMINI_API_KEY`, `GOOGLE_API_KEY`"],
            ["azure", "`AZURE_OPENAI_API_KEY`"],
            ["openrouter", "`OPENROUTER_API_KEY`"],
            ["groq", "`GROQ_API_KEY`"],
            ["deepseek", "`DEEPSEEK_API_KEY`"],
            ["xai", "`XAI_API_KEY`"],
            ["mistral", "`MISTRAL_API_KEY`"],
            ["cohere", "`COHERE_API_KEY`"],
            ["commandcode", "`CMD_API_KEY`"],
            ["custom preset", "`<ID>_API_KEY` (derived from the preset id)"],
            ["ollama / mock", "none required"],
          ],
        ),
        h3("Credentials file"),
        raw(`{
  "openai": { "apiKey": "sk-...", "baseUrl": "https://api.openai.com/v1" },
  "anthropic": { "apiKey": "sk-ant-..." }
}`, "~/.nexus/credentials.json"),
        p("The file is written with mode `600` (and tightened on save). `/key` verifies the key against the provider before saving it to config and credentials."),
        h3("Secrets stay out of tools"),
        p("`read` and read-only shell allowance both refuse `.env` and `.env.*` paths, except `.env.example`. This prevents accidental exfiltration of local secrets. Avoid putting keys in tracked files; prefer environment variables."),
        note("Keys are scoped to the active preset. A known preset cannot be redirected to another provider's endpoint, and a custom preset cannot borrow a known provider's key."),
      ]),

      page("privacy", "Safety", "What leaves your machine", "What Nexus sends over the network, where state lives, and what it does not do.", [
        h3("What leaves your machine"),
        list([
          "Model requests to the provider you configured, using your key and the prompt built from your prompt, instructions, skills, and tool results.",
          "Explicit `webfetch` and `websearch` calls when the model invokes those tools.",
          "Configured remote instruction URLs (optional, 5-second timeout).",
          "Nothing else: no telemetry, analytics, crash reporting, accounts, or update pings.",
        ]),
        h3("Local state"),
        table(
          ["Path", "Contents"],
          [
            ["`~/.nexus/nexus.db`", "Sessions, parts, usage, jobs, permissions, snapshots (`NEXUS_DB` overrides)"],
            ["`~/.nexus/credentials.json`", "API keys per preset, mode `600`"],
            ["`~/.nexus.json`", "Global config"],
            ["`.nexus.json`", "Nearest project config (merged over global)"],
            ["`~/.nexus/service.json`", "Running local service URL, pid, and token in its `password` field (`NEXUS_STATE_DIR` overrides the directory)"],
            ["`~/.nexus/worktrees/`", "Default location for created git worktrees"],
          ],
        ),
        h3("Network guards"),
        p("Outbound fetches from tools and remote instructions pass through `assertSafeHttpUrl` and `safeFetch`, which refuse loopback, private, link-local, CGNAT, and metadata hosts on every redirect hop. The local HTTP server binds `127.0.0.1` by default, requires a server token, and rejects non-loopback `Host` headers unless allowed with `--allow-host` / `NEXUS_ALLOWED_HOSTS` (or the programmatic `allowedHosts` option), which blocks DNS-rebinding attacks."),
        h3("Sessions stay local"),
        p("Sessions are plain SQLite rows. Export with `nexus export` when you want to move or inspect one. There is no cloud sync or shared session store."),
        tip("To keep keys off disk entirely, set provider env vars and never run `/key` to save them."),
      ]),

      page("security", "Safety", "Security guards", "The security guards in Nexus and their limits.", [
        table(
          ["Guard", "What it does"],
          [
            ["SSRF protection", "`assertSafeHttpUrl` / `safeFetch` refuse non-http(s), loopback, private, link-local, CGNAT, unique-local, and metadata hosts; redirects are revalidated"],
            ["Secret path denial", "`.env` and `.env.*` reads are denied by default; `.env.example` is allowed"],
            ["Read-only shell allowlist", "Only known safe commands with no escaping paths, no shell composition, and no dangerous flags are auto-allowed"],
            ["Workspace boundary", "Unattended runs deny outside-cwd paths unless `external_directory: allow`"],
            ["Permission gate", "Every mutating tool call is gated; plan mode denies mutation tools"],
            ["Doom-loop guard", "Repeated identical tool calls trigger an ask/deny rule"],
            ["Host allowlist", "Local server rejects non-loopback `Host` headers unless allowed via `--allow-host`, `NEXUS_ALLOWED_HOSTS`, or the programmatic `allowedHosts` option"],
            ["Server auth", "API routes require a server token (Bearer, Basic, or `x-nexus-token`); PTY WebSockets require a single-use ticket"],
            ["Dangerous MCP config", "Adding MCP servers over HTTP is disabled by default so a client cannot spawn commands"],
          ],
        ),
        p("The permission gate is conservative with shell: it tokenizes the command, rejects `; | & < >` and command substitution, checks read-only git subcommands, blocks dangerous flags like `--exec`, `--output`, and `--pre`, and rejects paths that escape cwd."),
        h3("What is not covered"),
        list([
          "There is no OS-level sandbox, seccomp profile, or container. Allowed commands run as your user.",
          "Prompt injection can still persuade the model to call allowed tools; review asks and avoid broad `allowTools: [\"bash\"]` rules.",
          "Secret-path denial is filename-based and does not scan file contents for leaked keys.",
          "SSRF guards protect model-invoked fetches, not your own shell commands.",
        ]),
        warn("Treat the permission gate as a safety layer, not a security boundary against a hostile model or repository."),
        cards([
          { title: "Approvals & permissions", href: "/docs/approvals", text: "Configure allow/deny/ask rules." },
          { title: "What leaves your machine", href: "/docs/privacy", text: "Network behavior and local state." },
          { title: "Credentials & secrets", href: "/docs/credentials", text: "Key resolution and secret paths." },
        ]),
      ]),
    ],
  },

  {
    title: "Configuration",
    pages: [
      page("settings", "Configuration", "Settings", "Global and project JSON config with environment overrides.", [
        p("Nexus reads `~/.nexus.json`, then the nearest `.nexus.json` walking up from cwd (the global file is never treated as a project file). Project keys override global keys. Environment variables override both."),
        h3("Example"),
        raw(`{
  "provider": "openai-compatible",
  "preset": "openai",
  "model": "gpt-4o",
  "maxSteps": 50,
  "compactModel": "gpt-4o-mini",
  "compactThreshold": 0.8,
  "baseUrl": "https://api.openai.com/v1",
  "autoTitle": true,
  "workspaceBoundary": true,
  "titleModel": "gpt-4o-mini",
  "instructions": ["docs/STYLE.md"],
  "permission": { "bash": { "rm *": "deny" } },
  "mcp": {},
  "lsp": {},
  "agents": {},
  "commands": {},
  "formatters": {},
  "diagnostics": {},
  "plugins": []
}`),
        table(
          ["Field", "Env override", "Default"],
          [
            ["`provider`", "`NEXUS_PROVIDER` (custom presets only)", "derived from preset"],
            ["`preset`", "`NEXUS_PRESET`", "`openai`"],
            ["`model`", "`NEXUS_MODEL` / `--model`", "provider default"],
            ["`maxSteps`", "`NEXUS_MAX_STEPS`", "`50`"],
            ["`compactModel`", "`NEXUS_COMPACT_MODEL`", "smallest suggested model for preset"],
            ["`compactThreshold`", "`NEXUS_COMPACT_THRESHOLD`", "`0.8`"],
            ["`baseUrl`", "`NEXUS_BASE_URL` / `AZURE_OPENAI_ENDPOINT`", "per preset"],
            ["`titleModel`", "—", "`compactModel`"],
            ["`autoTitle`", "—", "`true`"],
            ["`workspaceBoundary`", "—", "`true`"],
          ],
        ),
        p("Other fields: `permission` (see Approvals), `instructions`, `mcp`, `lsp`, `agents`, `commands`, `formatters`, `diagnostics`, and `plugins`."),
        h3("Validation"),
        p("The config must be a JSON object. `maxSteps` must be a positive number, `compactThreshold` between 0 and 1, and collections must have the expected shape. Parse errors include the config path; validation errors name the offending field. A bad config does not fall back silently."),
        p("`PATCH /api/experimental/config` updates provider/model/preset/baseUrl/apiKey; the shell uses it for `/key` and `/model`."),
      ]),

      page("env", "Configuration", "Environment variables", "Environment variables Nexus reads, grouped by purpose.", [
        table(
          ["Variable", "Used for"],
          [
            ["`NEXUS_PRESET`", "Override the active preset"],
            ["`NEXUS_PROVIDER`", "Override the adapter for custom presets"],
            ["`NEXUS_MODEL`", "Override the active model"],
            ["`NEXUS_BASE_URL`", "Override the provider base URL"],
            ["`NEXUS_MAX_STEPS`", "Step limit per turn"],
            ["`NEXUS_COMPACT_MODEL`", "Summarizer model for compaction"],
            ["`NEXUS_COMPACT_THRESHOLD`", "Compaction threshold (0–1)"],
            ["`NEXUS_DB`", "SQLite database path (default `~/.nexus/nexus.db`)"],
            ["`NEXUS_PORT`", "`nexus serve` port (default `4096`)"],
            ["`NEXUS_HOSTNAME`", "`nexus serve` bind host (default `127.0.0.1`)"],
            ["`NEXUS_SERVER_TOKEN`", "`nexus serve` bearer token (default random)"],
            ["`NEXUS_ALLOWED_HOSTS`", "Comma-separated non-loopback `Host` headers accepted by the local server"],
            ["`NEXUS_STATE_DIR`", "Service/config state directory (default `~/.nexus`)"],
            ["`NEXUS_URL`", "Explicit URL advertised by the local server"],
            ["`NEXUS_INSTALL_REPO`", "GitHub repo used by the installer"],
            ["`NEXUS_BIN`", "Install directory for the POSIX installer"],
            ["`ANTHROPIC_API_KEY`", "Anthropic key"],
            ["`OPENAI_API_KEY`", "OpenAI / OpenAI Responses key"],
            ["`GEMINI_API_KEY`, `GOOGLE_API_KEY`", "Google Gemini key"],
            ["`AZURE_OPENAI_API_KEY`", "Azure OpenAI key"],
            ["`AZURE_OPENAI_ENDPOINT`", "Azure deployment base URL"],
            ["`AZURE_OPENAI_API_VERSION`", "Azure API version (default `2024-10-21`)"],
            ["`OPENROUTER_API_KEY`", "OpenRouter key"],
            ["`GROQ_API_KEY`", "Groq key"],
            ["`DEEPSEEK_API_KEY`", "DeepSeek key"],
            ["`XAI_API_KEY`", "xAI key"],
            ["`MISTRAL_API_KEY`", "Mistral key"],
            ["`COHERE_API_KEY`", "Cohere key"],
            ["`CMD_API_KEY`", "Command Code key"],
            ["`<PRESET_ID>_API_KEY`", "Key for a custom preset (id uppercased, non-alphanumerics to `_`)"],
            ["`BRAVE_SEARCH_API_KEY`", "Brave search backend for `websearch`"],
            ["`COLORTERM`", "Enables truecolor TUI palette when it contains `truecolor` or `24bit`"],
          ],
        ),
        tip("Prefer environment variables over `~/.nexus/credentials.json` when you want keys to stay in memory or a secret manager."),
      ]),

      page("context-files", "Configuration", "Context files", "How AGENTS.md files, imports, and configured instruction paths are discovered and formatted.", [
        p("This page is the reference for instruction discovery. See Instructions & memory for the practical guide."),
        table(
          ["Location", "When"],
          [
            ["`~/.nexus/AGENTS.md`", "Global user instructions"],
            ["`~/.agents/AGENTS.md`", "Shared agent instructions"],
            ["`<repo root>/AGENTS.md` … `<cwd>/AGENTS.md`", "Every ancestor from the repo root (or filesystem root) down to cwd"],
            ["`<cwd>/.nexus/AGENTS.md`", "Project-local instructions"],
            ["Config `instructions`", "Extra files, relative to the declaring config, and http(s) URLs"],
          ],
        ),
        h3("Imports"),
        p("A line containing only `@path/to/file` (whitespace allowed around it) recursively includes that file. Relative paths resolve from the importing file's directory. Cycles are skipped, files are deduplicated, and import depth is capped at 8."),
        h3("Formatting in the prompt"),
        raw(`<instructions path="/abs/path/AGENTS.md">
...content...
</instructions>`, "prompt shape"),
        p("Files are ordered global → project root → cwd → configured extras, so later (nearer) instructions carry more weight. Each file is capped at 64 KB, up to 40 files and 96 KB total; truncation is marked inline."),
        h3("Remote instructions"),
        p("URLs in `instructions` are fetched after local files with a 5-second timeout. The fetch is optional: failures are skipped and never block a turn. URLs pass the same SSRF guard as `webfetch`."),
        note("A concise AGENTS.md with build/test commands and style rules is usually the highest-leverage configuration you can add to a repository."),
      ]),

      page("hooks", "Configuration", "Formatters & diagnostics", "Run local formatters and diagnostics after successful edits.", [
        p("`formatters` and `diagnostics` are command hooks executed after `write`, `edit`, or `apply_patch` succeed. Their output is appended to the tool result so the model sees failures and can fix them."),
        raw(`{
  "formatters": {
    "prettier": {
      "command": "npx prettier --write",
      "extensions": [".ts", ".tsx", ".js", ".json", ".md"]
    },
    "gofmt": { "command": ["gofmt", "-w"], "extensions": [".go"] }
  },
  "diagnostics": {
    "tsc": { "command": "npx tsc --noEmit --pretty false" }
  }
}`),
        table(
          ["Field", "Meaning"],
          [
            ["`command`", "String run through `bash -lc`, or an argv array"],
            ["`extensions`", "Only run for these file extensions (omit to run for all)"],
          ],
        ),
        p("`{file}` in the command or args is replaced with the changed path. If the command string does not already contain the file, the path is appended (shell-quoted). Each hook has a 30-second timeout. Non-zero formatter exit or any diagnostics output becomes a `[format:...]` / `[diagnostics:...]` note in the tool result."),
        h3("Behavior"),
        list([
          "Hooks run after each changed path in order: formatters then diagnostics.",
          "Failures are reported to the model, not swallowed.",
          "A hook timeout kills the child process and surfaces the note.",
          "If no hooks are configured, nothing runs after edits.",
        ]),
        note("Diagnostics output appears on every matching edit, which can be noisy. Scope commands to fast checks or use `extensions` to limit them."),
      ]),

      page("plugins", "Configuration", "Plugins", "Local plugin modules can add tools, wrap tools, adjust provider params, observe events, and audit permissions.", [
        p("Plugins are listed under `plugins` in config as paths or `{ path, options }` objects. Paths resolve relative to cwd; a directory resolves `index.ts`/`index.js`. A plugin module exports a hooks object as its default export or as a `plugin` export, or a factory function returning one."),
        raw(`{
  "plugins": ["./plugins/example.ts", { "path": "./plugins/guarded.ts", "options": { "strict": true } }]
}`, "~/.nexus.json"),
        h3("Plugin shape"),
        raw(`// plugins/example.ts
export default {
  name: "example",
  registerTools(ctx) {
    return [] // new Tool objects
  },
  tool(tool, ctx) {
    return tool // wrap, replace, or return undefined to hide
  },
  chatParams(params, ctx) {
    return { ...params, temperature: 0 }
  },
  event(event, ctx) {
    // observe engine events; must not throw
  },
  permission(req, ctx) {
    // observe { name, input, granted }; cannot override a deny
  },
  auth(provider) {
    return undefined // optional fallback key source
  },
}`),
        table(
          ["Hook", "Purpose"],
          [
            ["`name`", "Required identifier"],
            ["`registerTools(ctx)`", "Contribute additional tools"],
            ["`tool(tool, ctx)`", "Wrap, replace, or hide (`undefined`) a tool in the combined registry"],
            ["`chatParams(params, ctx)`", "Mutate provider request params before each call"],
            ["`event(event, ctx)`", "Observe engine events"],
            ["`permission(req, ctx)`", "Observe permission decisions"],
            ["`auth(provider)`", "Optional fallback auth; BYOK resolution still wins"],
          ],
        ),
        p("Hooks are isolated: an exception in one plugin is caught so one broken extension cannot break a turn or remove the built-in tools. Load failures are collected and surface as failed entries from `GET /api/plugin`."),
        note("Plugin tool wrapping applies to the built-in registry (plus tools added by plugins). MCP tools are registered after plugins load, so they are not wrapped. Returning `undefined` hides a tool."),
      ]),

      page("extend", "Configuration", "Ways to extend Nexus", "Every extension point in one map.", [
        table(
          ["Extension", "How it works", "Where configured"],
          [
            ["Instructions", "Layered `AGENTS.md`, imports, extra paths or URLs", "Files plus `instructions` in config"],
            ["Skills", "`SKILL.md` packs activated per session", "Skill roots, discovery automatic"],
            ["Custom commands", "Slash templates with `$ARGUMENTS` and `$1`", "`commands` in config"],
            ["Custom agents", "Named prompt, mode, model, and tool subset", "`agents` in config"],
            ["MCP servers", "External tools/resources/prompts over stdio, HTTP, or SSE", "`mcp` in config"],
            ["LSP servers", "Language-server navigation", "`lsp` in config"],
            ["Formatters and diagnostics", "Post-edit command hooks", "`formatters` / `diagnostics` in config"],
            ["Plugins", "Local TS/JS modules with hooks", "`plugins` in config"],
            ["Permission rules", "Allow/deny/ask policies and patterns", "`permission` in config"],
            ["Local server and SDK", "HTTP API, SSE, WebSocket PTYs, typed client", "`nexus serve`, `src/sdk`"],
          ],
        ),
        h3("Choosing an extension point"),
        list([
          "Use instructions for always-on repository conventions.",
          "Use skills for opt-in playbooks or procedures you want to toggle.",
          "Use commands for repeatable prompt shortcuts and agents for constrained personas.",
          "Use MCP when an external process already exposes tools, resources, or prompts.",
          "Use LSP for symbol navigation rather than text search.",
          "Use plugins when you need new tools, tool wrappers, request params, or event observation.",
          "Use formatters and diagnostics when the model should see formatting or type-check feedback after edits.",
        ]),
        cards([
          { title: "Instructions & memory", href: "/docs/instructions", text: "Always-on project context." },
          { title: "Skills", href: "/docs/skills", text: "SKILL.md packs." },
          { title: "Custom commands & agents", href: "/docs/commands-agents", text: "Templates and personas." },
          { title: "MCP servers", href: "/docs/mcp", text: "External tool servers." },
          { title: "Code intelligence", href: "/docs/code-intelligence", text: "LSP configuration." },
          { title: "Plugins", href: "/docs/plugins", text: "Local modules and hooks." },
        ]),
      ]),
    ],
  },

  {
    title: "Server, SDK & CI",
    pages: [
      page("server", "Server, SDK & CI", "Local server", "A loopback HTTP service for sharing a session store across terminals and clients.", [
        sh(`nexus serve                                      # 127.0.0.1:4096 with a random token
nexus serve --port 5000 --token my-token
NEXUS_PORT=5000 NEXUS_SERVER_TOKEN=... nexus serve`),
        table(
          ["Flag", "Env", "Default"],
          [
            ["`--hostname`", "`NEXUS_HOSTNAME`", "`127.0.0.1`"],
            ["`--port`", "`NEXUS_PORT`", "`4096`"],
            ["`--token`", "`NEXUS_SERVER_TOKEN`", "random base64url"],
            ["`--allow-host`", "`NEXUS_ALLOWED_HOSTS`", "none (loopback only)"],
            ["`--state-dir`", "`NEXUS_STATE_DIR`", "`~/.nexus`"],
          ],
        ),
        p("Repeat `--allow-host` or pass a comma-separated list (or set `NEXUS_ALLOWED_HOSTS`) to accept non-loopback `Host` headers, for example behind a reverse proxy or tunnel. `nexus service start` accepts the same flag."),
        p("The server writes `service.json` (mode `600`) containing its url, pid, version, and bearer token (stored in the `password` field). Clients like the shell, `nexus run --attach`, and `nexus service token` discover it from there."),
        h3("Managed service"),
        sh(`nexus service start        # background process; prints { url, pid, version }
nexus service status       # running state, url, pid, version
nexus service token        # print the discovery token
nexus service stop`),
        h3("Security"),
        list([
          "Loopback hosts are always accepted in the `Host` header; non-loopback hosts are rejected unless allowed with `--allow-host` / `NEXUS_ALLOWED_HOSTS` (or the programmatic `allowedHosts` option), defeating DNS rebinding.",
          "Every API request requires a server token: `Authorization: Bearer <token>`, Basic auth with the token as password, or the `x-nexus-token` header.",
          "Non-loopback origins receive no CORS.",
          "PTY WebSocket connections require a single-use ticket created by a normal authenticated request.",
          "Adding MCP servers over the HTTP API is disabled by default because it spawns commands.",
        ]),
        p("The server uses `NEXUS_DB` or `<stateDir>/nexus.db`. Orphan sessions left `running` at boot are marked `aborted`."),
        tip("`nexus run \"...\" --attach` and `nexus resume <id> --attach` drive turns through a running service instead of the in-process engine."),
      ]),

      page("api", "Server, SDK & CI", "HTTP API", "The typed HTTP contract behind the local server and SDK.", [
        p("Successful payloads use `{ data }`; failures use `{ error: { code, message } }`. The single route table lives in `src/server/contract.ts`, which drives the router, tests, and generated SDK."),
        table(
          ["Area", "Routes"],
          [
            ["Info and config", "`GET /api/info`, `GET /api/config`, `PATCH /api/experimental/config`"],
            ["Providers and models", "`GET /api/provider`, `GET /api/provider/:id`, `POST /api/provider/verify`, `GET /api/model`, `GET /api/model/default`"],
            ["Agents, commands, skills, tools", "`GET /api/agent`, `GET /api/command`, `GET /api/skill`, `GET /api/tool`"],
            ["Filesystem", "`GET /api/fs/list`, `GET /api/fs/read/*` (text), `GET /api/fs/find`, `POST /api/experimental/fs/write`"],
            ["MCP", "`GET /api/mcp`, `GET /api/mcp/resource`, `PUT/DELETE /api/experimental/mcp/:server`, connect/disconnect"],
            ["PTY", "`/api/pty` CRUD, `/api/pty/:id/input`, `/api/pty/:id/output`, `/connect-token`, WebSocket `/connect`"],
            ["Sessions", "`GET/POST /api/session`, `/api/session/:id`, revert, fork, export, import, usage, messages"],
            ["Turns", "`POST /api/session/:id/prompt`, `/interrupt`, `/permission/:requestID/reply`, `/question/:requestID/reply`"],
            ["Events", "`GET /api/event`, `GET /api/session/:id/event` (SSE), resumable via `?after=<cursor>`"],
          ],
        ),
        h3("Prompting"),
        sh(`curl -s -X POST http://127.0.0.1:4096/api/session/$ID/prompt \\
  -H "authorization: Bearer $TOKEN" -H "content-type: application/json" \\
  -d '{"text":"explain the permission gate","autoApprove":false}'`, "shell"),
        p("The prompt body accepts `text`, optional `images`, `autoApprove`, `mode`, a per-turn `model`, `skills`, and `agent`."),
        p("The response includes `{ cursor }`; subscribe to the session SSE stream from that cursor to receive `tokenDelta`, `toolCallStarted`, `permissionRequest`, `usage`, `contextUpdate`, `turnComplete`, and terminal events."),
        h3("Event streams and PTYs"),
        p("SSE events carry a global `cursor`, a per-session `seq`, `type`, and `data`. PTY sessions are WebSocket upgrades gated by single-use tickets; send `{ type: 'resize', cols, rows }` frames to resize."),
        note("Experimental routes are prefixed `/api/experimental/` and may change. JSON routes are stable within the contract."),
      ]),

      page("sdk", "Server, SDK & CI", "SDK", "A typed client generated from the same route contract the server implements.", [
        p("`NexusClient` in `src/sdk/client.ts` wraps the generated method surface. Construct it with a server URL and bearer token (from `service.json` or `nexus service token`)."),
        raw(`import { NexusClient } from "./src/sdk/client"

const client = new NexusClient({ url, token })

const session = await client.createSession({ cwd: process.cwd() })
const { cursor } = await client.prompt(session.id, { text: "add a test", autoApprove: false })

for await (const event of client.events({ sessionID: session.id, after: cursor })) {
  if (event.type === "tokenDelta") process.stdout.write(String(event.data.delta ?? ""))
  if (event.type === "permissionRequest") await client.replyPermission(session.id, String(event.data.id), "once")
  if (event.type === "turnComplete") break
}`, "example.ts"),
        h3("Surface"),
        list([
          "`api` is generated from `ROUTES`: one typed method per non-streaming route with parsed path params and response types.",
          "Ergonomic wrappers: `createSession`, `listSessions`, `prompt`, `messages`, `interrupt`, `replyPermission`, `replyQuestion`, `sessionUsage`, `exportSession`, `importSession`, `revertSession`, `forkSession`.",
          "`events({ sessionID?, after?, signal? })` returns an async generator over SSE wire events.",
          "`api.*` exposes filesystem, MCP, PTY, plugin, project, form, and generate routes.",
          "Errors throw `NexusApiError` with `status`, `code`, and `message`.",
        ]),
        p("The generated surface is regenerated with `bun run sdk:generate`. `src/sdk/generated.ts` should not be edited by hand."),
        note("The SDK ships in `src/sdk` and is not published as a standalone npm package. The client is ESM; run it with Bun or transpile it for Node. WebSocket PTY helpers return a `WebSocket`; use `ptyConnectToken` to mint a ticket first."),
      ]),

      page("headless", "Server, SDK & CI", "Headless & CI", "One-shot runs, NDJSON streams, attach mode, and CI gates.", [
        sh(`nexus run "explain the permission gate"                 # interactive when stdout is a TTY
nexus run "refactor src/tools/index.ts" --yes             # headless, auto-approve
nexus run "continue the refactor" --model gpt-4o --yes
nexus resume <session-id> --yes
nexus self-test --model claude-sonnet-4-20250514`),
        table(
          ["Flag", "Effect"],
          [
            ["`--yes` / `--auto`", "Auto-approve permission asks (also enables headless when stdout is not a TTY)"],
            ["`--model <id>`", "Model override for the run"],
            ["`--format ndjson`", "Emit one JSON engine event per line (`json` is accepted as an alias)"],
            ["`--plan` / `--build`", "Start in plan or build mode"],
            ["`--attach`", "Drive the turn through a running local service"],
          ],
        ),
        table(
          ["Exit code", "Meaning"],
          [
            ["`0`", "Done"],
            ["`1`", "Error"],
            ["`2`", "Aborted"],
            ["`3`", "Step limit reached"],
          ],
        ),
        p("Without `--yes`, a non-TTY stdout still runs headless but auto-approval is off, so any ask resolves to deny. Use `--yes` deliberately in CI."),
        h3("CI and evaluation"),
        p("The repository's CI runs `bun install`, `bun test`, `bun run typecheck`, a deterministic parity replay, and deterministic agent evals on every push and pull request."),
        sh(`bun test                 # all test suites
bun test src/parity      # Tier 1 parity replay (no key or network)
bun run eval             # 27 deterministic rubric tasks (no key or network)
bun run eval:live --model gemini-2.5-flash --preset gemini --runs 3   # release-only`),
        p("Tier 2 live evals run manually or weekly, never on pull requests. The release workflow publishes binaries on `v*` tags with checksums."),
        tip("Emit `--format ndjson` and parse events to build custom dashboards or stream turns into another UI."),
      ]),
    ],
  },

  {
    title: "Reference",
    pages: [
      page("cli", "Reference", "CLI reference", "Every CLI command, flag, and exit code.", [
        table(
          ["Command", "Usage"],
          [
            ["`nexus`", "Open the interactive shell"],
            ["`nexus run \"task\" [flags]`", "Run one turn (flags below)"],
            ["`nexus resume <id> [flags]`", "Continue a stored session"],
            ["`nexus migrate [dir]`", "One-time import of legacy JSONL sessions (default `~/.nexus/sessions`)"],
            ["`nexus export <id> [--format json|markdown] [--out <file>]`", "Export a session"],
            ["`nexus import <export.json>`", "Import a session (idempotent)"],
            ["`nexus revert <id> [--at <message-id>]`", "Drop a message and everything after it"],
            ["`nexus fork <id> [--at <message-id>] [--title <title>]`", "Fork before a boundary; prints the new id"],
            ["`nexus self-test [--model <m>]`", "Verify the provider streams a token"],
            ["`nexus serve [--port N] [--hostname H] [--token T] [--allow-host H] [--state-dir D]`", "Start the foreground local server"],
            ["`nexus service start|stop|status|token [--port N] [--hostname H] [--token T] [--allow-host H] [--state-dir D]`", "Manage a background server"],
            ["`nexus --version` / `nexus --help`", "Print version or usage"],
          ],
        ),
        h3("run / resume flags"),
        table(
          ["Flag", "Meaning"],
          [
            ["`--yes`, `--auto`", "Auto-approve permission asks"],
            ["`--model <id>`", "Model override"],
            ["`--format ndjson` (or `json`)", "NDJSON event stream"],
            ["`--plan`, `--build`", "Start in the given mode"],
            ["`--attach`", "Run through a discovered local service"],
          ],
        ),
        h3("Exit codes"),
        table(
          ["Code", "Meaning"],
          [
            ["`0`", "Done"],
            ["`1`", "Error"],
            ["`2`", "Aborted"],
            ["`3`", "Step limit reached"],
          ],
        ),
        note("During `run` and `resume`, the session id is printed to stderr so stdout stays clean for piped output and NDJSON."),
      ]),

      page("keybindings", "Reference", "Keybindings", "Shell keybindings and mouse behavior.", [
        table(
          ["Key", "When", "Action"],
          [
            ["`Enter`", "Idle", "Submit the prompt; run a slash command if the line starts with `/`"],
            ["`Enter`", "Turn running", "Queue steering input for the next provider boundary"],
            ["`Up` / `Down`", "Idle", "History previous/next, or move in an open slash menu"],
            ["`Left` / `Right`", "Idle", "Move the cursor"],
            ["`Shift+Tab`", "Idle", "Toggle plan/build mode"],
            ["`Escape`", "Idle", "Clear input or dismiss the slash menu"],
            ["`Ctrl+U`", "Idle", "Scroll up a page"],
            ["`Ctrl+D`", "Idle", "Scroll down a page"],
            ["`PageUp` / `PageDown`", "Idle", "Scroll by a viewport"],
            ["`Ctrl+C`", "Turn running", "Abort the turn"],
            ["`Ctrl+C`", "Idle", "Exit"],
            ["Mouse wheel", "Always", "Smooth line scrolling"],
            ["Mouse drag", "Always", "Select text; releasing copies to clipboard"],
          ],
        ),
        p("In overlays: pickers use arrows and Enter, Escape cancels, searchable pickers accept typing, and line prompts accept text plus Enter. Permission prompts offer Approve, Always allow, or Deny; question prompts step through each question."),
        note("During a running turn, slash commands are disabled; input is queued as steering. Editing keys remain live so you can compose the next line."),
      ]),

      page("session-format", "Reference", "Session format", "SQLite schema, part storage, statuses, and the export/import document.", [
        h3("Database tables"),
        table(
          ["Table", "Key columns", "Purpose"],
          [
            ["`sessions`", "id, projectId, parentId, forkBoundary, cwd, model, provider, title, status, usage counters, summary, timestamps", "One row per session"],
            ["`session_parts`", "sessionId, messageId, seq, partType, role, data, messageJson", "Append-only typed parts; `message_json` is the provider-ready projection"],
            ["`session_pending`", "id, sessionId, kind, data", "Queued input for steering"],
            ["`session_inbox`", "id, sessionId, data", "Completed background results"],
            ["`saved_permissions`", "id, projectId, tool, pattern, action", "Project-scoped remembered grants"],
            ["`permission_audit`", "id, sessionId, tool, input, action, source", "Every permission decision"],
            ["`jobs`", "id, sessionId, command, status, output, exitCode, starts/ends", "Background jobs"],
            ["`event_sequence`", "sessionId, seq, event", "Durable event log"],
            ["`worktrees`", "directory, strategy, createdAt", "Created worktrees"],
            ["`documents`", "id, sessionId, kind, data", "Snapshots and other durable docs"],
          ],
        ),
        p("Part types are `text`, `tool_call`, `tool_result`, and `compaction`. Message roles are `user`, `assistant`, and `tool`. A compaction summary is a user message with `synthetic: 'compaction'`."),
        h3("Statuses"),
        list([
          "`running` — a turn is active or was interrupted mid-flight by a crash.",
          "`done` — completed or reverted to a clean state.",
          "`aborted` — cancelled by the user or abandoned at boot.",
          "`error` — the provider or turn failed.",
          "`limit` — the step limit was reached.",
        ]),
        h3("Export document (schemaVersion 1)"),
        raw(`{
  "schemaVersion": 1,
  "session": {
    "id": "…", "cwd": "/repo", "model": "gpt-4o", "provider": "openai-compatible",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "parentId": "optional", "forkBoundary": "optional", "title": "optional"
  },
  "status": "done",
  "counters": {
    "inputTokens": 0, "outputTokens": 0, "reasoningTokens": 0,
    "cacheReadTokens": 0, "cacheWriteTokens": 0, "cost": 0
  },
  "messages": [{ "id": "optional", "message": { "role": "user", "content": "…" } }],
  "documents": [{ "id": "…", "kind": "snapshot", "data": {}, "createdAt": "…" }]
}`),
        p("`nexus import` validates the document and skips ids already present. Markdown export is for humans and is not round-trippable."),
        p("Each session is advanced by turns. Messages belong to a session; parts belong to a message; session status reflects the most recent turn outcome."),
      ]),

      page("troubleshooting", "Reference", "Troubleshooting", "Common failures and how to clear them.", [
        h3("not connected — run /key"),
        p("No resolvable API key for the active preset. Set the preset env var (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, etc.) or run `/key` in the shell."),
        h3("permission denied from a tool"),
        p("You denied the gate, a permission rule denied the call, or plan mode blocked a mutating tool. Check `permission` in config, or switch to build with `/build` or `Shift+Tab`."),
        h3("Tool calls outside the workspace ask every time"),
        p("Expected: paths containing `..`, `~`, or absolute paths outside the session cwd always trigger an ask-by-default `external_directory` decision. Save a grant with `always` or configure `external_directory` if you intend to work outside cwd."),
        h3("~/.nexus.json parse error"),
        p("The config must be a JSON object. The error includes the path. Fix or remove the file; defaults apply when it is missing. Validate types: `maxSteps` positive, `compactThreshold` 0–1."),
        h3("Ollama shows no models"),
        p("Ensure Ollama is running (`ollama serve`) and the model is pulled (`ollama pull llama3.2`). The default base URL is `http://127.0.0.1:11434/v1`. The `ollama` preset needs no key."),
        h3("Provider returns 404 for a Gemini model"),
        p("Google retires model ids for new accounts. Use the suggestions in the `/model` picker (`gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-3.5-flash`) and check `nexus self-test`."),
        h3("Step limit reached"),
        p("The turn hit `maxSteps` (default 50) and the session is marked `limit`. Continue with `nexus resume <id> --yes` or raise `maxSteps` in config. Change the model instructions or split the task if it loops."),
        h3("An MCP server is not responding"),
        p("List servers with `GET /api/mcp` and check the connection error. A slow or broken server is skipped after a 10-second connect cap. Verify the command and args by running them manually; stdio servers must speak newline-delimited JSON-RPC."),
        h3("The local server says 403"),
        p("Requests must include the server token (`Authorization: Bearer <token>`, using the `password` field from `service.json` or `nexus service token`). Non-loopback `Host` headers are rejected by default; pass `--allow-host <host>` or set `NEXUS_ALLOWED_HOSTS` if you access the server through a tunnel or reverse proxy."),
        h3("Sessions disappeared or are marked aborted"),
        p("Sessions left `running` when the process exits are marked `aborted` at the next server boot. Stored data remains under `NEXUS_DB` or `~/.nexus/nexus.db`; export it before moving machines."),
        tip("For provider connectivity, run `nexus self-test [--model <m>]`. It sends one prompt and exits `0` on any token."),
        cards([
          { title: "CLI reference", href: "/docs/cli", text: "Commands, flags, and exit codes." },
          { title: "Approvals & permissions", href: "/docs/approvals", text: "Why a tool was denied." },
          { title: "Credentials & secrets", href: "/docs/credentials", text: "Key resolution order." },
          { title: "Local server", href: "/docs/server", text: "Auth, host guards, and service discovery." },
        ]),
      ]),
    ],
  },
];

let counter = 0;
export const DOC_GROUPS: DocGroup[] = RAW_GROUPS.map((group) => ({
  title: group.title,
  pages: group.pages.map((pg) => ({ ...pg, number: String(++counter).padStart(2, "0") })),
}));

export const DOC_PAGES: DocPage[] = DOC_GROUPS.flatMap((group) => group.pages);

export function getDocPage(slug: string): DocPage | undefined {
  return DOC_PAGES.find((pg) => pg.slug === slug);
}

export function docNeighbors(slug: string): {
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
} {
  const index = DOC_PAGES.findIndex((pg) => pg.slug === slug);
  if (index === -1) return {};
  const prevPage = index === 0 ? undefined : DOC_PAGES[index - 1];
  const nextPage = DOC_PAGES[index + 1];
  return {
    prev: prevPage
      ? { title: prevPage.title, href: `/docs/${prevPage.slug}` }
      : { title: "Overview", href: "/docs" },
    ...(nextPage ? { next: { title: nextPage.title, href: `/docs/${nextPage.slug}` } } : {}),
  };
}
