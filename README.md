<div align="center">

```
 ███╗   ██╗███████╗██╗  ██╗██╗   ██╗███████╗
 ████╗  ██║██╔════╝╚██╗██╔╝██║   ██║██╔════╝
 ██╔██╗ ██║█████╗   ╚███╔╝ ██║   ██║███████╗
 ██║╚██╗██║██╔══╝   ██╔██╗ ██║   ██║╚════██║
 ██║ ╚████║███████╗██╔╝ ██╗╚██████╔╝███████║
 ╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝
```

# Nexus

**Terminal-first, model-agnostic harness for software development.**

[![CI](https://img.shields.io/github/actions/workflow/status/masralai/nexus/ci.yml?style=flat-square&label=CI)](https://github.com/masralai/nexus/actions)
![Bun](https://img.shields.io/badge/Bun-%3E%3D1.0-black?style=flat-square&logo=bun)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-%3E%3D20-3c873a?style=flat-square&logo=node.js&logoColor=white)

*One binary. Any provider. Durable sessions in SQLite.*

[Overview](#overview) • [Quick start](#quick-start) • [Installation](#installation) • [Usage](#usage) • [Configuration](#configuration) • [Architecture](#architecture) • [Tools](#tools) • [Troubleshooting](#troubleshooting)

</div>

---

## Overview

Nexus is a BYOK agent harness that runs **Turns** against a **Provider** with an optional workspace **Tool** layer and durable **Sessions**. It is not a hosted platform — your terminal is the interface, your keys stay local, and sessions live in a local SQLite database with typed message parts.

Use it as an interactive shell for day-to-day coding or as a headless one-shot runner in CI. The same **Turn launcher** powers both (`src/cli/launch.ts`).

> [!TIP]
> No account required. Credentials live in `~/.nexus/credentials.json` and env vars always win over the file (`src/cli/credentials.ts`).

## Features

- **Model-agnostic** — Anthropic, OpenAI (Chat Completions and Responses), Google Gemini, Azure OpenAI, OpenRouter, Groq, DeepSeek, xAI, Mistral, Cohere, Command Code, and local Ollama, plus any OpenAI-compatible endpoint via a custom base URL (`src/providers/presets.ts`)
- **Two agent modes** — `plan` (read-only, auto-allowed) and `build` (full tools with approval)
- **Permission gate** — readonly tools and safe read-only `bash` commands inside the session cwd are auto-allowed by default; mutating/ambiguous `bash` and paths outside cwd ask, and every decision is auditable per Session (`src/engine/permission.ts`)
- **28 built-in tools** — file ops, search, patching, undo/snapshots, todos, LSP navigation, MCP, background jobs, git worktrees, web fetch/search, and sub-agents (`src/tools/index.ts`)
- **Durable sessions** — SQLite at `~/.nexus/nexus.db` with typed parts, revert/fork, JSON/Markdown export and import, and a one-time legacy JSONL migration (`src/engine/sqlite.ts`, `nexus migrate`)
- **Local HTTP API and SDK** — `nexus serve` exposes a typed `/api/...` surface with SSE event streams, WebSocket PTYs, and a generated `NexusClient` SDK that mirrors the route contract (`src/server/contract.ts`, `src/sdk/generated.ts`)
- **Real prompt architecture** — policy and environment in the provider system channel, layered `AGENTS.md` discovery, per-tool truncation, pairing-safe compaction, and generated Session titles (`src/engine/prompt.ts`, `src/engine/instructions.ts`, `src/engine/compact.ts`, `src/engine/title.ts`)
- **Steering and accounting** — input typed during a Turn is queued and applied at the next provider boundary; every Session exposes token, cache and cost counters plus its effective catalog entry
- **Skills** — reusable instruction packs discovered from `.agents/skills`, `~/.claude/skills`, and `~/.cursor/skills-cursor` (`src/skills/index.ts`)
- **Commands, agents, and plugins** — config-defined slash commands, custom agent prompts/tool sets, and isolated local plugin modules (`src/cli/commands.ts`, `src/plugins/load.ts`)
- **Ink TUI** — live turn view, stream viewport, mouse wheel scroll, permission picker (`src/tui/shell.tsx`)

## Prerequisites

- [Bun](https://bun.sh) >= 1.0 (runtime + package manager)
- An API key for at least one provider (or a local Ollama instance — no key needed)

## Installation

### Linux / macOS

```bash
curl -fsSL https://raw.githubusercontent.com/masralai/nexus/main/scripts/install.sh | sh
# -> ~/.local/bin/nexus (add to PATH if prompted)
nexus --version
```

Custom repo or mirror:

```bash
curl -fsSL https://raw.githubusercontent.com/myorg/nexus/main/scripts/install.sh | NEXUS_INSTALL_REPO=myorg/nexus sh
```

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/masralai/nexus/main/scripts/install.ps1 | iex
# -> %USERPROFILE%\.local\bin\nexus.exe
nexus --version
```

### Without installing

```bash
bunx --package masralai/nexus nexus --help
# or from source
git clone https://github.com/masralai/nexus
cd nexus
bun install
bun run src/cli/main.ts --help
```

### Build a standalone binary

```bash
bun install
bun run build:compile   # -> dist/nexus
./dist/nexus --help
```

> [!NOTE]
> Releases publish `nexus-linux-amd64`, `nexus-linux-arm64`, `nexus-darwin-amd64`, `nexus-darwin-arm64`, `nexus-windows-amd64.exe`, and a `checksums.txt` on every `v*` tag via `.github/workflows/release.yml`.

> [!NOTE]
> Windows on ARM64 has no native Bun compile target yet, so the installer downloads the amd64 build, which runs under Windows' x64 emulation.

## Quick start

```bash
# 1. Launch the shell
nexus

# 2. Inside the shell, connect a provider
/key          # picker: Anthropic / OpenAI / Gemini / OpenRouter / Groq / DeepSeek / Ollama / Other
# paste API key when prompted -> saved to ~/.nexus/credentials.json (mode 600)

# 3. Pick a model
/model        # choose from preset suggestions or type a custom id

# 4. Run a task
# type in the composer and press Enter — or headless:
nexus run "add tests for session resume" --yes
```

> [!IMPORTANT]
> Env vars override the credentials file. Set `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, etc. to avoid writing keys to disk.

## Usage

### Interactive shell

```bash
nexus                 # opens the Ink shell in the current directory
```

Composer keys: `Enter` send, `Up`/`Down` history, `Ctrl+U`/`Ctrl+D` or mouse wheel to scroll, `Shift+Tab` toggle plan/build, `Ctrl+C` abort turn (second press exits). While a Turn runs, keep typing and press `Enter` to steer; the line is queued and applied at the next safe boundary.

Slash commands (`src/tui/slash.ts`):

| Command | Description |
|---------|-------------|
| `/key` | Connect provider + API key |
| `/model` | Set model (preset suggestions + custom) |
| `/skill [name\|clear]` | Activate a skill; bare `/skill` opens searchable picker |
| `/skills` | Alias for `/skill` |
| `/agent [name]` | Select a config-defined custom agent |
| `/{skill-id}` | Activate a skill directly by id (e.g. `/tdd`) |
| `/plan` | Switch to read-only plan mode |
| `/build` | Switch to build mode (full tools) |
| `/resume` | Continue a past session |
| `/new` | Start a fresh session |
| `/help` | List commands |
| `/quit`, `/exit` | Exit |

Skills are discovered from (first match wins) `src/skills/index.ts`:

```
./.agents/skills  >  ~/.agents/skills  >  ~/.claude/skills  >  ~/.cursor/skills-cursor
```

Activate via `/skill`, `/skills` picker (searchable), or `/{skill-id}` when the id matches a discovered skill.

### One-shot and headless

```bash
# Interactive TUI (default when stdout is a TTY)
nexus run "explain the permission gate"

# Headless — streams tokens to stdout, no prompts
nexus run "refactor src/tools/index.ts" --yes

# Specify model and resume
nexus run "continue the refactor" --model gpt-4o --yes
nexus resume <session-id> --yes

# Check provider connectivity
nexus self-test --model claude-sonnet-4-20250514
```

Exit codes: `0` done, `1` error, `2` aborted, `3` step limit reached (`src/cli/run.ts`). A step-limited session is persisted with status `limit`.

`--yes` (or piping / non-TTY) auto-approves permission asks. Without it, the gate yields `permissionRequest` events and the TUI shows a picker (`src/tui/permission-gate.tsx`).

### Resume

```bash
nexus resume 5467a7c8-...          # exact session id
# or inside the shell
/resume                            # picker sorted by createdAt desc
```

Sessions live in SQLite at `~/.nexus/nexus.db` (override with `NEXUS_DB`). Each message is stored as typed parts (`text`, `tool_call`, `tool_result`, `compaction`). Existing JSONL sessions are imported once with `nexus migrate [dir]` (default `~/.nexus/sessions`).

### Revert, fork, and export

```bash
nexus export <id>                        # JSON to stdout (round-trip format)
nexus export <id> --format markdown      # human-readable transcript
nexus export <id> --out session.json
nexus import session.json                # idempotent: existing ids are skipped
nexus revert <id> [--at <message-id>]    # drop that message and everything after it
nexus fork <id> [--at <message-id>]      # branch before a boundary; prints the new id
```

HTTP clients use the same capabilities: `POST /api/session/:id/revert`, `POST /api/session/:id/fork`, `GET /api/session/:id/export`, `POST /api/session/import`, `GET /api/session/:id/usage` and `GET /api/session/:id/message` (messages carry stable `id` fields).

### Local HTTP API and SDK

`nexus serve` starts a foreground server on loopback and registers `service.json` so clients can discover the URL and token.

```bash
nexus serve                                     # 127.0.0.1:4096, random token
nexus serve --port 5000 --token my-token       # explicit port and token
NEXUS_PORT=5000 NEXUS_SERVER_TOKEN=... nexus serve
```

Flags and environment: `--hostname` / `NEXUS_HOSTNAME`, `--port` / `NEXUS_PORT`, `--token` / `NEXUS_SERVER_TOKEN`, `--state-dir`. Only loopback hosts are trusted by default; non-loopback Host headers are rejected as a DNS-rebinding guard, and non-loopback origins get no CORS (`src/security.ts`).

The route table lives in `src/server/contract.ts` and is the single source of truth for the router, tests, and the generated `NexusClient` SDK in `src/sdk/generated.ts`. Successful payloads use `{ data }`, failures use `{ error: { code, message } }`. Event streams (`/api/event`, `/api/session/:id/event`) are SSE with resumable global cursors; PTY sessions are WebSocket upgrades gated by single-use tickets.

```bash
nexus service start        # background managed server
nexus service status       # url, pid, version
nexus service token        # print the discovery token
nexus service stop
```

### Attach to a running server

`nexus run --attach` and `nexus resume --attach` drive a Turn through a running server instead of launching the engine in-process, so multiple terminals can share one session store (`src/cli/attach.ts`).

## Configuration

### Config file

`~/.nexus.json` (`src/cli/config.ts`):

```json
{
  "provider": "openai-compatible",
  "preset": "openai",
  "model": "gpt-4o",
  "maxSteps": 50,
  "compactModel": "gpt-4o-mini",
  "compactThreshold": 0.8,
  "baseUrl": "https://api.openai.com/v1",
  "commands": {
    "review": "Review $ARGUMENTS for bugs and missing tests",
    "release": { "template": "Prepare release $1", "description": "release checklist", "agent": "release" }
  },
  "agents": {
    "release": {
      "description": "Conservative release engineer",
      "mode": "plan",
      "tools": ["read", "grep", "glob", "task"],
      "prompt": "Never mutate files without explicit approval."
    }
  },
  "plugins": ["./plugins/example.ts"]
}
```

| Field | Env override | Default |
|-------|--------------|---------|
| `provider` | `NEXUS_PROVIDER` (custom presets only) | derived from preset |
| `preset` | `NEXUS_PRESET` | `openai` |
| `model` | `NEXUS_MODEL` / `--model` | `""` (provider default) |
| `maxSteps` | `NEXUS_MAX_STEPS` | `50` |
| `compactModel` | `NEXUS_COMPACT_MODEL` | smallest suggested model for the active preset |
| `compactThreshold` | `NEXUS_COMPACT_THRESHOLD` | `0.8` |
| `titleModel` | — | `compactModel` |
| `autoTitle` | — | `true` |
| `baseUrl` | `NEXUS_BASE_URL` (custom endpoints) | per preset |

### Presets and providers

`src/providers/presets.ts`:

| Preset | Adapter | Base URL | Suggested models |
|--------|---------|----------|------------------|
| `anthropic` | `anthropic` | Anthropic API | `claude-sonnet-4-20250514`, `claude-opus-4-20250514`, `claude-3-5-haiku-latest` |
| `openai` | `openai-compatible` | `https://api.openai.com/v1` | `gpt-4o`, `gpt-4o-mini`, `o3-mini` |
| `openai-responses` | `openai-responses` | `https://api.openai.com/v1` | `gpt-4.1`, `o3`, `o4-mini` |
| `gemini` | `gemini` | `https://generativelanguage.googleapis.com/v1beta` | `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.0-flash` |
| `azure` | `azure` | (your deployment) | `gpt-4o`, `gpt-4o-mini` |
| `openrouter` | `openai-compatible` | `https://openrouter.ai/api/v1` | `anthropic/claude-sonnet-4`, `openai/gpt-4o`, `google/gemini-2.5-pro` |
| `groq` | `openai-compatible` | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile`, `llama-3.1-8b-instant` |
| `deepseek` | `openai-compatible` | `https://api.deepseek.com/v1` | `deepseek-chat`, `deepseek-reasoner` |
| `xai` | `openai-compatible` | `https://api.x.ai/v1` | `grok-4` |
| `mistral` | `openai-compatible` | `https://api.mistral.ai/v1` | `mistral-large-latest` |
| `cohere` | `openai-compatible` | `https://api.cohere.ai/compatibility/v1` | `command-r-plus` |
| `commandcode` | `openai-compatible` | `https://api.commandcode.ai/provider/v1` | `deepseek/deepseek-v4.1-flash`, `moonshotai/Kimi-K3`, `gpt-6.1-sol` |
| `ollama` | `openai-compatible` | `http://127.0.0.1:11434/v1` | `llama3.2`, `qwen2.5-coder`, `deepseek-r1` |

`Other` lets you enter a custom id + base URL for any OpenAI-compatible endpoint.

### Credentials

`~/.nexus/credentials.json` (`src/cli/credentials.ts`, mode `600`):

```json
{
  "openai": { "apiKey": "sk-...", "baseUrl": "https://api.openai.com/v1" },
  "anthropic": { "apiKey": "sk-ant-..." }
}
```

Resolution order per preset `envKeys`: env var first (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`/`GOOGLE_API_KEY`, `CMD_API_KEY` for Command Code, etc.), then credentials file. Keys are scoped to the active preset and never borrowed across providers. The `mock` provider needs no key.

**Instructions.** Discovery loads global `AGENTS.md`, then project files from the repository root toward the working directory, plus `@`-imports and configured `instructions` paths/URLs. Relative configured paths resolve from the `.nexus.json` that declared them. Auto-discovery of nearby subtree `AGENTS.md` files when a file is read is planned for M3.

## Architecture

```
Session (SQLite) ──► Turn launcher (src/cli/launch.ts) ──► Turn (src/engine/loop.ts)
                        │ provider + compactProvider               │
                        │ registry (Tools)                         │ stream tokens + toolCalls
                        │ config + store                           ▼
                        └─────────────────────────────────► Permission gate (src/engine/permission.ts)
                                                               allow / deny / ask
                                                                   │
                                                          Tool execute ──► Session append
                                                                   │
                                                          Context assembly + maybeCompact
```

A **Session** holds many **Messages** and is advanced by **Turns**. Each Turn builds a system channel from policy, environment, instructions, and skills, streams from the Provider with the durable history, gates every tool call, executes all Tool calls in parallel in one step (optimistic, provider-ordered), and appends results as typed parts.

Key seams:

- **Turn launcher** — single place that builds provider, compact provider, registry, and store (shared by shell and CLI).
- **Permission gate** — single decision per tool call (`decide()` + `gateToolCall()`); readonly tools and safe read-only `bash` in cwd → allow, mutating/ambiguous `bash` or outside cwd → ask, denied tools → deny.
- **Agent mode** — `plan` advertises only readonly tools and denies `write`/`edit`/`bash` (`src/engine/mode.ts`); `build` advertises all.
- **Prompt assembly** — the system channel + per-tool truncation are prompt-only; durable history is never mutated except by compaction.

## Tools

`src/tools/index.ts` — 28 tools registered by `defaultTools()`:

| Tool | Readonly | Input | Description |
|------|----------|-------|-------------|
| `read` | yes | `{ path, offset?, limit? }` | Read a file (line-windowed) — emit N parallel `read` for N files |
| `list` | yes | `{ path? }` | List a directory (prefer over `bash ls`) |
| `glob` | yes | `{ pattern }` | Find files by glob |
| `grep` | yes | `{ pattern, path? }` | Regex search (skips dotfiles/`node_modules`) |
| `write` | no | `{ path, content }` | Create/overwrite a file |
| `edit` | no | `{ path, oldString, newString }` | Exact-string replacement |
| `apply_patch` | no | `{ patch }` | Multi-file / multi-occurrence patch |
| `bash` | no | `{ command }` | Run a shell command through the persistent PTY |
| `undo` | no | `{ snapshotId? }` | Revert the most recent file snapshot, or a specific one |
| `snapshots` | no | `{ action: "list"\|"restore", id? }` | List or restore durable file snapshots for the Session |
| `todowrite` | no | `{ todos?, merge?, action? }` | Manage a durable, restart-surviving todo list |
| `todoread` | yes | `{}` | Read the durable todo list |
| `task` | yes | `{ prompt, subagent_type?: "explore"\|"plan" }` | Spawn parallel sub-agent(s) for research — emit N `task` in one step |
| `question` | yes | `{ questions: [{ header, question, options }] }` | Ask the operator structured questions and block until answered |
| `lsp` | yes | `{ operation, file?, line?, character?, query? }` | Language-server navigation and symbols |
| `job_start` / `job_status` / `job_list` / `job_kill` | mixed | `{ command }`, `{ id }` | Background jobs with output retained across steps |
| `inbox` | yes | `{}` | Read completed background results for the Session |
| `worktree_create` / `worktree_list` / `worktree_remove` | mixed | `{ name?, branch?, from?, directory? }`, `{ directory, force? }` | Isolated git worktrees on their own branches |
| `webfetch` | yes | `{ url, format?: "text"\|"html" }` | Fetch a URL (refuses loopback, private, and metadata hosts) |
| `websearch` | yes | `{ query, limit? }` | Web search via Brave (`BRAVE_SEARCH_API_KEY`) or DuckDuckGo HTML |
| `git_status` | yes | `{}` | Working tree and branch status |
| `git_diff` | yes | `{ staged?, path? }` | Unstaged or staged changes |
| `git_log` | yes | `{ limit?, path? }` | Recent commits |

> [!WARNING]
> Safe read-only `bash` commands inside the session cwd may run without approval, but prefer `list`/`glob`/`read`/`grep` for file operations. Mutating or ambiguous shell commands still require approval.

## Agent modes

| Mode | Advertised tools | Permission | System guidance |
|------|------------------|------------|-----------------|
| `plan` | readonly only | `denyTools: [write, edit, bash]` | *"explore and propose a plan; do not implement"* |
| `build` | all | none extra | — |

Toggle with `/plan` `/build` or `Shift+Tab` in the shell, or `mode` in `runTurn()` (`src/cli/launch.ts`).

## Sessions and skills

**Sessions** are append-only rows in SQLite (`src/engine/sqlite.ts`):

```
sessions         id, cwd, model, provider, title, status, created_at
session_parts    session_id, message_id, seq, part_type, data, message_json
```

Status is one of `running`, `done`, `aborted`, `error`, or `limit` (step limit reached). Compaction summaries are stored as synthetic `compaction` parts. Forks record `parent_id` and `fork_boundary`; reverts remove the boundary message and everything after it. Token, cache, reasoning and cost counters are persisted per Session, and the API returns the matching catalog entry alongside usage.

**Skills** are `SKILL.md` files with optional YAML frontmatter (`name`, `description`). Active skills are concatenated (capped at 12k chars each) into the system prompt for every Turn step (`src/skills/index.ts`).

## Project structure

```
nexus/
├── src/
│   ├── cli/          # main.ts, launch.ts (turn launcher), config.ts, credentials.ts, run.ts, serve.ts, service.ts, session.ts, attach.ts, commands.ts
│   ├── engine/       # loop.ts, sqlite.ts, store.ts, schema.ts, migrations.ts, prompt.ts, instructions.ts, context.ts, compact.ts, permission.ts, mode.ts, title.ts, bus.ts, session-io.ts, types.ts
│   ├── providers/    # index.ts, presets.ts, catalog.ts, anthropic.ts, openai-compatible.ts, openai-responses.ts, gemini.ts, mock.ts, sse.ts, retry.ts
│   ├── tools/        # index.ts (file/shell/search/patch/snapshot), worktree.ts, jobs.ts, patch.ts, lsp.ts, task.ts, todo.ts, question.ts, git.ts, web.ts
│   ├── runtime/      # pty.ts, mcp.ts, lsp.ts, jobs.ts, worktree.ts, hooks.ts
│   ├── plugins/      # hooks.ts (stable seam), load.ts (local modules)
│   ├── server/       # HTTP API, contract.ts, router.ts, SSE feed, PTY tickets, auth, service state
│   ├── sdk/          # client.ts, generated.ts
│   ├── skills/       # index.ts (discover/format/filter)
│   ├── parity/       # replay harness and reference comparator
│   ├── tui/          # shell.tsx, live-turn.tsx, stream.tsx, permission-gate.tsx, picker.tsx, ...
│   ├── security.ts   # host/SSRF/path-boundary guards
│   └── version.ts    # released version constant
├── scripts/          # install.sh, install.ps1, parity scripts, sdk-generate.ts
├── fixtures/providers/  # recorded provider fixtures
├── fixtures/parity/     # pinned parity fixture + reference transcript
├── web/              # Next.js marketing site (landing page)
├── test/             # integration suites (cli, server, sdk, web)
└── .github/workflows/ # ci.yml, release.yml
```

## Development

```bash
bun install
bun test                 # bun:test, all suites
bun run typecheck        # tsc --noEmit
bun run src/cli/main.ts --help
```

CI runs `bun install` → `bun test` → `bun run typecheck` on every push/PR to `main` (`.github/workflows/ci.yml`). A separate `parity` job runs the Tier 1 replay gate.

### Parity harness

Nexus is measured against a pinned reference build (`f7d5b6ffc4`, v2.1.2, recorded in `fixtures/parity/read-file.json`). Tier 1 is deterministic and needs no API key: `src/parity/replay.test.ts` replays recorded provider streams through the real Turn loop and compares Session parts, tool order, step count and status against `fixtures/parity/reference.json`.

```bash
bun test src/parity                                   # Tier 1 gate
bun run parity <actual.json> <reference.json>         # compare two recorded transcripts
bun run parity --actual-command <cmd> --reference-command <cmd> --fixture fixtures/parity/read-file.json
```

`fixtures/parity/reference.json` is currently a structural golden. To replace it with a real recording, run the fixture scenario against the pinned reference build with a key, export that session, then map it:

```bash
<reference-cli> session export --sanitize <session> > /tmp/export.json
bun scripts/parity-record.ts /tmp/export.json --exit-code 0 > fixtures/parity/reference.json
```

The comparator, command runner and export mapper live in `src/parity/harness.ts`, `scripts/parity.ts` and `src/parity/session-export.ts`. Tier 2 (live models) is release-only and never runs in pull-request CI.

### Agent evals

Two tiers measure agent behaviour, both grading rubrics rather than "the run finished".

**Tier 1 — deterministic, runs in PR CI.** `fixtures/eval/tasks.json` holds 27 tasks, each pairing a scripted provider transcript with machine-checkable assertions: which tools were used, which were refused, what was said, and how many steps it took. No API key, no network, about a second.

```bash
bun run eval                      # all tasks
bun run eval --task read-single-file
bun run eval --json               # machine-readable report
```

**Tier 2 — live models, release-only.** The same tasks against a real provider, relaxed so a model may take a different valid route (`src/eval/relax.ts`), repeated N times and gated on pass rate rather than a single sample.

```bash
bun run eval:live --model gemini-2.5-flash --preset gemini --runs 3
bun run eval:live --threshold 0.8 --runs 5 --json
```

Relaxation is deliberately conservative: exact tool sequences become set membership, step budgets gain slack, and `refused` becomes `forbiddenTools` — a live agent that never attempts a forbidden tool is behaving *better* than one that attempts and is blocked. Safety assertions are never relaxed.

| | Tier 1 | Tier 2 |
|---|---|---|
| provider | scripted transcript | real |
| runs | 1 | 3 by default |
| gate | every task | task pass rate ≥ threshold |
| CI | every pull request | `workflow_dispatch` / weekly |

`eval-live.yml` runs Tier 2 manually or weekly, never on pull requests — live results are statistical, and a suite that flakes trains people to ignore it.

## Troubleshooting

**`not connected — run /key`**
No resolvable API key. Set the env var for your preset (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, etc.) or run `/key` in the shell to write `~/.nexus/credentials.json`.

**`permission denied` from a tool**
You denied the gate, or `plan` mode denied `write`/`edit`/`bash`. Switch to `build` with `/build` or `Shift+Tab`.

**Tool calls outside the workspace ask every time**
Expected. Paths containing `..`, `~`, or absolute paths outside the session `cwd` always trigger `ask` (`src/engine/permission.ts`).

**`~/.nexus.json: ...` parse error**
The config file must be a JSON object. Delete or fix `~/.nexus.json` and retry; defaults will be used if it is missing (`src/cli/config.ts`).

**Ollama shows no models**
Ensure Ollama is running (`ollama serve`) and the model is pulled (`ollama pull llama3.2`). The default base URL is `http://127.0.0.1:11434/v1`.

> [!TIP]
> Run `nexus self-test` to verify the provider can stream. It sends a single `pong` prompt and exits `0` on any token (`src/cli/run.ts`).

---

<div align="center">

Built for the terminal. Bring your own key.

</div>
