import { expect, test } from "bun:test"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Runtime, RuntimeControls } from "../../src/cli/launch"
import type { NexusConfig } from "../../src/cli/config"
import type { LspControl, McpControl, PtyControl, PtyInfo, Tool } from "../../src/engine/types"
import { SQLiteStore } from "../../src/engine/sqlite"
import { PluginRegistry } from "../../src/plugins/hooks"
import { MockProvider, type MockResponse } from "../../src/providers/mock"
import { startServer, type ServerHandle } from "../../src/server/server"
import { MemoryPtyTickets, type PtyTicketStore } from "../../src/server/pty-ticket"
import { question } from "../../src/tools/question"
import { VERSION } from "../../src/version"

/** Best-effort temp cleanup; Windows can keep handles open briefly after close. */
function cleanup(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true })
  } catch {
    /* the OS will reap the temp dir */
  }
}

function testConfig(over: Partial<NexusConfig> = {}): NexusConfig {
  return {
    provider: "mock",
    preset: "mock",
    model: "mock",
    maxSteps: 5,
    compactModel: "mock",
    compactThreshold: 0.8,
    autoTitle: true,
    workspaceBoundary: true,
    ...over,
  }
}

const echo: Tool = {
  name: "echo",
  description: "echo",
  schema: { type: "object" },
  readonly: true,
  async execute(input) {
    return { ok: true, output: JSON.stringify(input) }
  },
}

const danger: Tool = {
  name: "danger",
  description: "mutates something",
  schema: { type: "object" },
  readonly: false,
  async execute() {
    return { ok: true, output: "danger-ok" }
  },
}

const ask: Tool = { ...question, readonly: true }

function fakeLsp(): LspControl {
  return { query: async () => ({ ok: true, output: "" }), status: () => [] }
}

function fakeMcp(): McpControl {
  const status = [{ name: "demo", connected: false, transport: "stdio" }]
  return {
    tools: () => [],
    call: async () => ({ ok: true, output: "" }),
    resources: async () => [{ server: "demo", uri: "file:///readme", name: "README" }],
    readResource: async (server, uri) => ({ server, uri, text: "hello" }),
    prompts: async () => [],
    getPrompt: async () => ({}),
    status: () => status,
    connect: async (name) => {
      const server = name ? status.find((item) => item.name === name) : status[0]
      if (server) server.connected = true
    },
    disconnect: async (name) => {
      for (const server of status) if (!name || server.name === name) server.connected = false
    },
    add: async (name, config) => {
      if (!status.some((server) => server.name === name)) {
        status.push({
          name,
          connected: true,
          transport: (config as { url?: string }).url ? "http" : "stdio",
        })
      }
    },
    remove: async (name) => {
      const index = status.findIndex((server) => server.name === name)
      if (index >= 0) status.splice(index, 1)
    },
    close: async () => undefined,
  }
}

function fakePty(fallbackCwd: string): PtyControl {
  const shells = new Map<string, { info: PtyInfo; buffer: string }>()
  return {
    run: async () => ({ output: "", exitCode: 0 }),
    close: () => shells.clear(),
    create: (id, opts = {}) => {
      const info: PtyInfo = {
        id,
        title: opts.title ?? "bash",
        command: opts.command ?? "bash",
        args: opts.args ?? [],
        cwd: opts.cwd ?? fallbackCwd,
        status: "running",
        pid: 4321,
      }
      shells.set(id, { info, buffer: "" })
      return info
    },
    list: () => [...shells.values()].map((shell) => shell.info),
    get: (id) => shells.get(id)?.info,
    update: (id, opts) => {
      const shell = shells.get(id)
      if (!shell) throw new Error(`pty ${id} not found`)
      if (opts.title !== undefined) shell.info.title = opts.title
      return shell.info
    },
    write: (id, data) => {
      const shell = shells.get(id)
      if (!shell) throw new Error(`pty ${id} not found`)
      shell.buffer += data
    },
    output: (id, offset = 0) => {
      const shell = shells.get(id)
      if (!shell) throw new Error(`pty ${id} not found`)
      return { data: shell.buffer.slice(offset), offset: shell.buffer.length }
    },
    remove: (id) => {
      shells.delete(id)
    },
  }
}

function fakeControls(dir: string): RuntimeControls {
  return { pty: fakePty(dir), lsp: fakeLsp(), mcp: fakeMcp() }
}

interface TestServer {
  server: ServerHandle
  store: SQLiteStore
  dir: string
  configPath: string
  credentialsPath: string
}

async function withServer(
  opts: {
    script?: MockResponse[]
    tools?: Tool[]
    config?: Partial<NexusConfig>
    title?: MockResponse[]
    controls?: RuntimeControls
    plugins?: PluginRegistry
    tickets?: PtyTicketStore
    allowRemoteMcpConfig?: boolean
  },
  run: (ctx: TestServer) => Promise<void>,
): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "nexus-server-"))
  const store = new SQLiteStore({ path: join(dir, "state", "nexus.db") })
  const runtime: Runtime = {
    cfg: testConfig(opts.config),
    provider: new MockProvider(opts.script ?? []),
    compactProvider: new MockProvider(),
    ...(opts.title ? { titleProvider: new MockProvider(opts.title) } : {}),
    ...(opts.plugins ? { plugins: opts.plugins } : {}),
    ...(opts.controls ? { controls: opts.controls } : {}),
    registry: new Map((opts.tools ?? []).map((tool) => [tool.name, tool])),
    store,
    ...(opts.tickets ? { tickets: opts.tickets } : {}),
  }
  const configPath = join(dir, "home", ".nexus.json")
  const credentialsPath = join(dir, "home", ".nexus", "credentials.json")
  const server = await startServer({
    store,
    token: "test-token",
    port: 0,
    hostname: "127.0.0.1",
    defaultCwd: dir,
    config: runtime.cfg,
    runtimeFactory: () => runtime,
    configPath,
    credentialsPath,
    ...(opts.allowRemoteMcpConfig ? { allowRemoteMcpConfig: true } : {}),
  })
  try {
    await run({ server, store, dir, configPath, credentialsPath })
  } finally {
    await server.stop()
    store.close()
    cleanup(dir)
  }
}

async function call(
  server: ServerHandle,
  path: string,
  init: RequestInit = {},
  token: string | null = "test-token",
): Promise<Response> {
  const headers = new Headers(init.headers)
  if (token !== null) headers.set("authorization", `Bearer ${token}`)
  if (init.body !== undefined && !headers.has("content-type")) headers.set("content-type", "application/json")
  return fetch(`${server.url}${path}`, { ...init, headers })
}

async function post(server: ServerHandle, path: string, value: unknown): Promise<Response> {
  return call(server, path, { method: "POST", body: JSON.stringify(value) })
}

async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T
}

async function waitFor<T>(fn: () => Promise<T | undefined>, timeout = 3_000): Promise<T> {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const value = await fn()
    if (value !== undefined) return value
    await Bun.sleep(10)
  }
  throw new Error("timed out waiting for condition")
}

interface Frame {
  id?: number
  event?: string
  data?: Record<string, unknown>
}

function parseFrame(raw: string): Frame {
  const frame: Frame = {}
  for (const line of raw.split("\n")) {
    if (line.startsWith("id: ")) frame.id = Number(line.slice(4))
    else if (line.startsWith("event: ")) frame.event = line.slice(7)
    else if (line.startsWith("data: ")) frame.data = JSON.parse(line.slice(6)) as Record<string, unknown>
  }
  return frame
}

async function readSse(
  url: string,
  token: string,
  stop: (frame: Frame) => boolean,
  timeout = 3_000,
): Promise<Frame[]> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  const frames: Frame[] = []
  try {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
    expect(res.status).toBe(200)
    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let index = buffer.indexOf("\n\n")
      while (index >= 0) {
        const raw = buffer.slice(0, index)
        buffer = buffer.slice(index + 2)
        if (raw.startsWith(":")) {
          index = buffer.indexOf("\n\n")
          continue
        }
        const frame = parseFrame(raw)
        frames.push(frame)
        if (stop(frame)) return frames
        index = buffer.indexOf("\n\n")
      }
    }
    return frames
  } finally {
    clearTimeout(timer)
    controller.abort()
  }
}

async function sessionStatus(server: ServerHandle, id: string): Promise<string> {
  const res = await call(server, `/api/session/${id}`)
  const body = await json<{ data: { status: string } }>(res)
  return body.data.status
}

test("requires the server token", async () => {
  await withServer({}, async ({ server }) => {
    const missing = await fetch(`${server.url}/api/info`)
    expect(missing.status).toBe(401)
    const body = await json<{ error: { code: string } }>(missing)
    expect(body.error.code).toBe("unauthorized")

    const ok = await call(server, "/api/info")
    expect(ok.status).toBe(200)
    const info = await json<{ data: { version: string; pid: number } }>(ok)
    expect(info.data.version).toBe(VERSION)
    expect(info.data.pid).toBe(process.pid)

    // A token in the query string must NOT authenticate: it leaks through logs
    // and history, so only headers are accepted.
    const query = await fetch(`${server.url}/api/info?token=test-token`)
    expect(query.status).toBe(401)
  })
})

test("session lifecycle and messages", async () => {
  await withServer({ script: [{ content: "hello" }] }, async ({ server }) => {
    const created = await post(server, "/api/session", { title: "first" })
    expect(created.status).toBe(201)
    const { data: session } = await json<{ data: { id: string; title: string } }>(created)
    expect(session.id.startsWith("ses_")).toBe(true)
    expect(session.title).toBe("first")

    const list = await call(server, "/api/session")
    expect(list.status).toBe(200)
    const listed = await json<{ data: Array<{ id: string }>; cursor: Record<string, unknown> }>(list)
    expect(listed.data.map((item) => item.id)).toContain(session.id)
    expect(listed.cursor).toEqual({})

    const patched = await call(server, `/api/session/${session.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "renamed" }),
    })
    expect(patched.status).toBe(204)
    const fetched = await call(server, `/api/session/${session.id}`)
    expect((await json<{ data: { title: string } }>(fetched)).data.title).toBe("renamed")

    const prompt = await post(server, `/api/session/${session.id}/prompt`, { text: "hi" })
    expect(prompt.status).toBe(200)
    await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

    const messages = await call(server, `/api/session/${session.id}/message`)
    const { data: stored } = await json<{ data: Array<{ role: string; content: string }> }>(messages)
    expect(stored.map((message) => message.role)).toEqual(["user", "assistant"])
    expect(stored[1].content).toBe("hello")

    const removed = await call(server, `/api/session/${session.id}`, { method: "DELETE" })
    expect(removed.status).toBe(204)
    expect((await call(server, `/api/session/${session.id}`)).status).toBe(404)
  })
})

test("streams replayable SSE events with global cursors", async () => {
  await withServer({ script: [{ content: "hello" }] }, async ({ server }) => {
    const created = await post(server, "/api/session", {})
    const { data: session } = await json<{ data: { id: string } }>(created)
    await post(server, `/api/session/${session.id}/prompt`, { text: "hi" })
    await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

    const frames = await readSse(
      `${server.url}/api/session/${session.id}/event?after=0`,
      "test-token",
      (frame) => frame.event === "runComplete",
    )
    const events = frames.map((frame) => frame.event)
    expect(events).toContain("messageAdded")
    expect(events).toContain("tokenDelta")
    expect(events).toContain("runComplete")
    const first = frames[0]
    expect(first.id).toBeGreaterThan(0)
    expect(first.data?.sessionID).toBe(session.id)

    const resumed = await readSse(
      `${server.url}/api/session/${session.id}/event?after=${first.id}`,
      "test-token",
      (frame) => frame.event === "runComplete",
    )
    expect(resumed.every((frame) => (frame.id ?? 0) > (first.id ?? 0))).toBe(true)

    const all = await readSse(
      `${server.url}/api/event?after=0`,
      "test-token",
      (frame) => frame.event === "runComplete",
    )
    expect(all.some((frame) => frame.data?.sessionID === session.id)).toBe(true)
  })
})

test("persists session mutation events and supports model/provider updates", async () => {
  await withServer({ script: [{ content: "hello" }] }, async ({ server }) => {
    const created = await post(server, "/api/session", { title: "initial" })
    const { data: session } = await json<{ data: { id: string } }>(created)

    const patched = await call(server, `/api/session/${session.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "renamed", model: "mock", provider: "mock" }),
    })
    expect(patched.status).toBe(204)
    const updated = await json<{ data: { title: string; model: string; provider: string } }>(
      await call(server, `/api/session/${session.id}`),
    )
    expect(updated.data).toMatchObject({ title: "renamed", model: "mock", provider: "mock" })

    const invalid = await call(server, `/api/session/${session.id}`, { method: "PATCH", body: JSON.stringify({}) })
    expect(invalid.status).toBe(400)

    await post(server, `/api/session/${session.id}/prompt`, { text: "hi" })
    await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))
    const frames = await readSse(
      `${server.url}/api/event?after=0`,
      "test-token",
      (frame) =>
        frame.event === "sessionStatus" &&
        (frame.data?.data as { status?: string } | undefined)?.status === "done",
    )
    const types = frames.filter((frame) => frame.data?.sessionID === session.id).map((frame) => frame.event)
    expect(types).toContain("sessionCreated")
    expect(types).toContain("sessionUpdated")
    expect(types).toContain("sessionStatus")

    expect((await call(server, `/api/session/${session.id}`, { method: "DELETE" })).status).toBe(204)
    const deleted = await readSse(
      `${server.url}/api/event?after=0`,
      "test-token",
      (frame) => frame.event === "sessionDeleted",
    )
    expect(deleted.some((frame) => frame.event === "sessionCreated")).toBe(true)
    expect(deleted.some((frame) => frame.event === "sessionDeleted")).toBe(true)
  })
})

test("permission requests are answered over HTTP", async () => {
  await withServer(
    {
      script: [
        { toolCalls: [{ id: "c1", name: "danger", input: { value: 1 } }] },
        { content: "done" },
      ],
      tools: [danger],
    },
    async ({ server }) => {
      const created = await post(server, "/api/session", {})
      const { data: session } = await json<{ data: { id: string } }>(created)
      await post(server, `/api/session/${session.id}/prompt`, { text: "go" })

      const pending = await waitFor(async () => {
        const res = await call(server, `/api/session/${session.id}/permission`)
        const body = await json<{ data: Array<{ id: string; name: string }> }>(res)
        return body.data.length ? body.data : undefined
      })
      expect(pending[0].name).toBe("danger")

      const reply = await post(server, `/api/session/${session.id}/permission/${pending[0].id}/reply`, {
        decision: true,
      })
      expect(reply.status).toBe(204)
      await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

      const messages = await call(server, `/api/session/${session.id}/message`)
      const { data: stored } = await json<{ data: Array<{ role: string; result?: { output: string } }> }>(messages)
      const tool = stored.find((message) => message.role === "tool")
      expect(tool?.result?.output).toBe("danger-ok")
    },
  )
})

test("question requests are answered over HTTP", async () => {
  await withServer(
    {
      script: [
        {
          toolCalls: [
            {
              id: "q1",
              name: "question",
              input: {
                questions: [{ header: "Pick", question: "Which?", options: [{ label: "A" }] }],
              },
            },
          ],
        },
        { content: "done" },
      ],
      tools: [ask],
    },
    async ({ server }) => {
      const created = await post(server, "/api/session", {})
      const { data: session } = await json<{ data: { id: string } }>(created)
      await post(server, `/api/session/${session.id}/prompt`, { text: "go" })

      const pending = await waitFor(async () => {
        const res = await call(server, `/api/session/${session.id}/question`)
        const body = await json<{ data: Array<{ id: string }> }>(res)
        return body.data.length ? body.data : undefined
      })
      const reply = await post(server, `/api/session/${session.id}/question/${pending[0].id}/reply`, {
        answers: [{ header: "Pick", question: "Which?", answer: "A" }],
      })
      expect(reply.status).toBe(204)
      await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

      const messages = await call(server, `/api/session/${session.id}/message`)
      const { data: stored } = await json<{ data: Array<{ role: string; result?: { output: string } }> }>(messages)
      const tool = stored.find((message) => message.role === "tool")
      expect(tool?.result?.output).toContain("Answer: A")
    },
  )
})

test("exposes config, providers, models, agents, commands, and tools", async () => {
  await withServer(
    {
      config: {
        commands: { review: "Review the diff" },
        agents: { reviewer: { description: "Reviews code", mode: "plan" } },
      },
    },
    async ({ server, dir }) => {
      mkdirSync(join(dir, ".agents", "skills", "demo"), { recursive: true })
      writeFileSync(
        join(dir, ".agents", "skills", "demo", "SKILL.md"),
        "---\nname: Demo\ndescription: demo skill\n---\nUse the demo.\n",
      )
      const config = await json<{ data: { model: string } }>(await call(server, "/api/config"))
      expect(config.data.model).toBe("mock")

      const providers = await json<{ data: Array<{ id: string; configured: boolean }> }>(
        await call(server, "/api/provider"),
      )
      expect(providers.data.some((provider) => provider.id === "openai")).toBe(true)
      expect(JSON.stringify(providers.data)).not.toContain("sk-")

      const models = await json<{ data: Array<{ id: string }> }>(await call(server, "/api/model"))
      expect(models.data.some((model) => model.id === "gpt-4o")).toBe(true)

      const agents = await json<{ data: Array<{ id: string }> }>(await call(server, "/api/agent"))
      expect(agents.data.map((agent) => agent.id)).toEqual(expect.arrayContaining(["build", "plan", "reviewer"]))

      const commands = await json<{ data: Array<{ name: string }> }>(await call(server, "/api/command"))
      expect(commands.data[0].name).toBe("review")

      const skills = await json<{ data: Array<{ id: string }> }>(await call(server, "/api/skill"))
      expect(skills.data.some((skill) => skill.id === "demo")).toBe(true)

      const planTools = await json<{ data: Array<{ name: string }> }>(
        await call(server, "/api/tool?mode=plan"),
      )
      expect(planTools.data.some((tool) => tool.name === "write")).toBe(false)
      const buildTools = await json<{ data: Array<{ name: string }> }>(
        await call(server, "/api/tool?mode=build"),
      )
      expect(buildTools.data.some((tool) => tool.name === "write")).toBe(true)
    },
  )
})

test("sessions expose usage, model capabilities, and stable message ids", async () => {
  await withServer(
    {
      script: [
        { content: "hello", usage: { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 200 } },
      ],
      config: { model: "gpt-4o" },
    },
    async ({ server }) => {
      const created = await post(server, "/api/session", {})
      const { data: session } = await json<{ data: { id: string } }>(created)
      await post(server, `/api/session/${session.id}/prompt`, { text: "hi" })
      await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

      const fetched = await json<{
        data: { usage: { inputTokens: number; outputTokens: number; cost: number }; modelInfo: { id: string } }
      }>(await call(server, `/api/session/${session.id}`))
      expect(fetched.data.usage).toMatchObject({ inputTokens: 1000, outputTokens: 100 })
      expect(fetched.data.usage.cost).toBeGreaterThan(0)
      expect(fetched.data.modelInfo.id).toBe("gpt-4o")

      const usage = await json<{ data: { inputTokens: number; model: { id: string } } }>(
        await call(server, `/api/session/${session.id}/usage`),
      )
      expect(usage.data.inputTokens).toBe(1000)
      expect(usage.data.model.id).toBe("gpt-4o")

      const messages = await json<{ data: Array<{ id: string; role: string }> }>(
        await call(server, `/api/session/${session.id}/message`),
      )
      expect(messages.data.map((message) => message.role)).toEqual(["user", "assistant"])
      expect(messages.data.every((message) => message.id.startsWith("msg_"))).toBe(true)
    },
  )
})

test("revert and fork operate on durable message boundaries", async () => {
  await withServer(
    { script: [{ content: "first" }, { content: "second" }] },
    async ({ server }) => {
      const created = await post(server, "/api/session", { title: "lifecycle" })
      const { data: session } = await json<{ data: { id: string } }>(created)

      await post(server, `/api/session/${session.id}/prompt`, { text: "one" })
      await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))
      await post(server, `/api/session/${session.id}/prompt`, { text: "two" })
      await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

      const messages = await json<{ data: Array<{ id: string; role: string; content?: string }> }>(
        await call(server, `/api/session/${session.id}/message`),
      )
      expect(messages.data.map((message) => message.content)).toEqual(["one", "first", "two", "second"])

      const secondPrompt = messages.data[2]
      const forked = await post(server, `/api/session/${session.id}/fork`, { messageID: secondPrompt.id })
      expect(forked.status).toBe(201)
      const { data: fork } = await json<{ data: { id: string; parentId: string; forkBoundary: string } }>(forked)
      expect(fork.parentId).toBe(session.id)
      expect(fork.forkBoundary).toBe(secondPrompt.id)
      const forkMessages = await json<{ data: Array<{ content?: string }> }>(
        await call(server, `/api/session/${fork.id}/message`),
      )
      expect(forkMessages.data.map((message) => message.content)).toEqual(["one", "first"])

      const reverted = await post(server, `/api/session/${session.id}/revert`, { messageID: secondPrompt.id })
      expect(reverted.status).toBe(200)
      const after = await json<{ data: Array<{ content?: string }> }>(
        await call(server, `/api/session/${session.id}/message`),
      )
      expect(after.data.map((message) => message.content)).toEqual(["one", "first"])
    },
  )
})

test("export and import round-trip a session over HTTP", async () => {
  await withServer(
    { script: [{ content: "remembered", usage: { inputTokens: 10, outputTokens: 5 } }] },
    async ({ server }) => {
      const created = await post(server, "/api/session", { title: "portable" })
      const { data: session } = await json<{ data: { id: string } }>(created)
      await post(server, `/api/session/${session.id}/prompt`, { text: "keep this" })
      await waitFor(async () => ((await sessionStatus(server, session.id)) === "done" ? true : undefined))

      const exported = await json<{ data: { session: { id: string }; messages: unknown[] } }>(
        await call(server, `/api/session/${session.id}/export`),
      )
      expect(exported.data.messages).toHaveLength(2)
      await call(server, `/api/session/${session.id}`, { method: "DELETE" })
      expect((await call(server, `/api/session/${session.id}`)).status).toBe(404)

      const imported = await post(server, "/api/session/import", exported.data)
      expect(imported.status).toBe(201)
      const restored = await json<{ data: Array<{ content?: string }> }>(
        await call(server, `/api/session/${session.id}/message`),
      )
      expect(restored.data.map((message) => message.content)).toEqual(["keep this", "remembered"])

      const again = await post(server, "/api/session/import", exported.data)
      expect(again.status).toBe(200)
      expect((await json<{ data: { imported: boolean } }>(again)).data.imported).toBe(false)
    },
  )
})

test("prompt during an active Turn is queued and applied at the next safe boundary", async () => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  const blocker: Tool = {
    name: "blocker",
    description: "blocks until released",
    schema: { type: "object" },
    readonly: true,
    async execute() {
      await gate
      return { ok: true, output: "released" }
    },
  }
  await withServer(
    {
      script: [
        { toolCalls: [{ id: "b1", name: "blocker", input: {} }] },
        { content: "first answer" },
        { content: "steered answer" },
      ],
      tools: [blocker],
    },
    async ({ server }) => {
      const created = await post(server, "/api/session", {})
      const { data: session } = await json<{ data: { id: string } }>(created)
      const first = await post(server, `/api/session/${session.id}/prompt`, { text: "start" })
      expect(first.status).toBe(200)
      await waitFor(async () => {
        const res = await call(server, `/api/session/${session.id}/message`)
        const body = await json<{ data: Array<{ role: string }> }>(res)
        return body.data.some((message) => message.role === "assistant") ? true : undefined
      })

      const steered = await post(server, `/api/session/${session.id}/prompt`, { text: "actually do this" })
      expect(steered.status).toBe(202)
      release()
      await waitFor(async () =>
        ((await sessionStatus(server, session.id)) === "done" ? true : undefined),
      )

      const messages = await json<{ data: Array<{ role: string; content?: string; result?: { output: string } }> }>(
        await call(server, `/api/session/${session.id}/message`),
      )
      expect(messages.data.map((message) => message.content) as unknown[]).toEqual([
        "start",
        null,
        undefined,
        "actually do this",
        "first answer",
      ])
      expect(messages.data.some((message) => message.result?.output === "released")).toBe(true)
    },
  )
})

test("auto titles are generated from the first exchange", async () => {
  await withServer(
    {
      script: [{ content: "The resume path now deduplicates messages." }],
      title: [{ content: "Repair resume deduplication" }],
    },
    async ({ server }) => {
      const created = await post(server, "/api/session", {})
      const { data: session } = await json<{ data: { id: string; title: string } }>(created)
      await post(server, `/api/session/${session.id}/prompt`, { text: "why do resumes duplicate messages?" })
      await waitFor(async () => {
        const res = await call(server, `/api/session/${session.id}`)
        const body = await json<{ data: { title: string } }>(res)
        return body.data.title === "Repair resume deduplication" ? true : undefined
      })
      const fetched = await json<{ data: { title: string } }>(await call(server, `/api/session/${session.id}`))
      expect(fetched.data.title).toBe("Repair resume deduplication")
    },
  )
})

test("exposes location, filesystem, project, reference, form, and plugin routes", async () => {
  const plugins = new PluginRegistry().use({ name: "fixture" })
  await withServer(
    { config: { instructions: ["AGENTS.md"] }, plugins, controls: fakeControls(tmpdir()) },
    async ({ server, dir }) => {
      mkdirSync(join(dir, "src"))
      writeFileSync(join(dir, "src", "a.ts"), "export const a = 1\n")

      const location = await json<{ data: { directory: string; project: { id: string } } }>(
        await call(server, `/api/location?directory=${encodeURIComponent(dir)}`),
      )
      expect(location.data.directory).toBe(dir)
      expect(location.data.project.id.startsWith("proj_")).toBe(true)

      const projects = await json<{ data: Array<{ id: string; canonical: string }> }>(
        await call(server, "/api/project"),
      )
      expect(projects.data.some((project) => project.canonical === dir)).toBe(true)

      const patched = await json<{
        data: { name: string; commands: { start: string } }
      }>(
        await call(server, `/api/project/${location.data.project.id}`, {
          method: "PATCH",
          body: JSON.stringify({ name: "Renamed", commands: { start: "bun dev" } }),
        }),
      )
      expect(patched.data).toMatchObject({ name: "Renamed", commands: { start: "bun dev" } })
      const updatedProjects = await json<{ data: Array<{ id: string; name: string }> }>(
        await call(server, "/api/project"),
      )
      expect(updatedProjects.data.find((project) => project.id === location.data.project.id)?.name).toBe("Renamed")

      const listed = await json<{ data: Array<{ path: string; type: string }> }>(
        await call(server, `/api/fs/list?directory=${encodeURIComponent(dir)}&path=src`),
      )
      expect(listed.data).toContainEqual({ path: "src/a.ts", type: "file" })

      const read = await call(server, `/api/fs/read/src/a.ts?directory=${encodeURIComponent(dir)}`)
      expect(await read.text()).toBe("export const a = 1\n")
      const etag = read.headers.get("etag")
      expect(etag).toBeTruthy()
      expect(read.headers.get("accept-ranges")).toBe("bytes")
      const cached = await call(server, `/api/fs/read/src/a.ts?directory=${encodeURIComponent(dir)}`, {
        headers: { "if-none-match": etag! },
      })
      expect(cached.status).toBe(304)
      const partial = await call(server, `/api/fs/read/src/a.ts?directory=${encodeURIComponent(dir)}`, {
        headers: { range: "bytes=0-5" },
      })
      expect(partial.status).toBe(206)
      expect(await partial.text()).toBe("export")

      const found = await json<{ data: Array<{ path: string; type: string }> }>(
        await call(server, `/api/fs/find?directory=${encodeURIComponent(dir)}&query=a.ts`),
      )
      expect(found.data).toContainEqual({ path: "src/a.ts", type: "file" })

      const written = await call(server, `/api/experimental/fs/write?directory=${encodeURIComponent(dir)}&path=notes/new.txt`, {
        method: "POST",
        body: "hello",
        headers: { "content-type": "text/plain" },
      })
      expect(written.status).toBe(200)
      expect(readFileSync(join(dir, "notes", "new.txt"), "utf8")).toBe("hello")

      const references = await json<{ data: Array<{ name: string }> }>(
        await call(server, `/api/reference?directory=${encodeURIComponent(dir)}`),
      )
      expect(references.data[0]?.name).toBe("AGENTS.md")

      const forms = await json<{ data: unknown[] }>(await call(server, "/api/form"))
      expect(forms.data).toEqual([])

      const loaded = await json<{ data: Array<{ id: string; state: { status: string } }> }>(
        await call(server, "/api/plugin"),
      )
      expect(loaded.data[0]?.id).toBe("fixture")
      expect(loaded.data[0]?.state.status).toBe("active")
      const checked = await json<{ data: Array<{ id: string }> }>(
        await call(server, "/api/plugin/check", { method: "POST" }),
      )
      expect(checked.data[0]?.id).toBe("fixture")
      const updatedPlugins = await json<{ data: Array<{ id: string }> }>(
        await call(server, "/api/plugin/update", { method: "POST" }),
      )
      expect(updatedPlugins.data[0]?.id).toBe("fixture")

      const debug = await json<{ data: Array<{ directory: string }> }>(await call(server, "/api/debug/location"))
      expect(debug.data.some((entry) => entry.directory === dir)).toBe(true)
      const evicted = await call(server, `/api/debug/location?directory=${encodeURIComponent(dir)}`, {
        method: "DELETE",
      })
      expect(evicted.status).toBe(204)
    },
  )
})

test("exposes MCP status, connect/disconnect, resources, and one-shot generation", async () => {
  await withServer(
    { script: [{ content: "generated" }], controls: fakeControls(tmpdir()), allowRemoteMcpConfig: true },
    async ({ server }) => {
    const pending = await json<{ data: Array<{ name: string; status: { status: string } }> }>(
      await call(server, "/api/mcp"),
    )
    expect(pending.data[0]).toMatchObject({ name: "demo", status: { status: "pending" } })

    expect((await call(server, "/api/experimental/mcp/demo/connect", { method: "POST" })).status).toBe(204)
    const connected = await json<{ data: Array<{ status: { status: string } }> }>(await call(server, "/api/mcp"))
    expect(connected.data[0]?.status.status).toBe("connected")

    const resources = await json<{ data: { resources: Array<{ uri: string }> } }>(
      await call(server, "/api/mcp/resource"),
    )
    expect(resources.data.resources[0]?.uri).toBe("file:///readme")
    const resource = await json<{ data: { text: string } }>(
      await call(server, `/api/mcp/resource/demo?uri=${encodeURIComponent("file:///readme")}`),
    )
    expect(resource.data.text).toBe("hello")

    expect(
      (
        await call(server, "/api/experimental/mcp/extra", {
          method: "PUT",
          body: JSON.stringify({ config: { type: "stdio", command: "echo" } }),
        })
      ).status,
    ).toBe(204)
    const added = await json<{ data: Array<{ name: string; status: { status: string } }> }>(
      await call(server, "/api/mcp"),
    )
    expect(added.data).toContainEqual({ name: "extra", status: { status: "connected" } })
    expect((await call(server, "/api/experimental/mcp/extra", { method: "DELETE" })).status).toBe(204)
    expect((await call(server, "/api/experimental/mcp/extra", { method: "DELETE" })).status).toBe(404)

    expect((await call(server, "/api/experimental/mcp/demo/disconnect", { method: "POST" })).status).toBe(204)
    const disconnected = await json<{ data: Array<{ status: { status: string } }> }>(await call(server, "/api/mcp"))
    expect(disconnected.data[0]?.status.status).toBe("pending")

    const generated = await json<{ data: { text: string } }>(
      await post(server, "/api/experimental/generate", { prompt: "hello" }),
    )
    expect(generated.data.text).toBe("generated")
  })
})

test("updates config and credentials over HTTP", async () => {
  await withServer({}, async ({ server, configPath, credentialsPath }) => {
    const res = await call(server, "/api/experimental/config", {
      method: "PATCH",
      body: JSON.stringify({
        preset: "openai",
        model: "gpt-4o-mini",
        baseUrl: "https://example.test/v1",
        apiKey: "sk-test",
      }),
    })
    expect(res.status).toBe(204)
    expect(JSON.parse(readFileSync(configPath, "utf8"))).toMatchObject({
      preset: "openai",
      provider: "openai-compatible",
      model: "gpt-4o-mini",
      baseUrl: "https://example.test/v1",
    })
    expect(JSON.parse(readFileSync(credentialsPath, "utf8"))).toMatchObject({
      openai: { apiKey: "sk-test", baseUrl: "https://example.test/v1" },
    })
  })
})

test("manages PTY and persistent terminal sessions over HTTP", async () => {
  await withServer({ controls: fakeControls(tmpdir()), tickets: new MemoryPtyTickets() }, async ({ server }) => {
    const created = await post(server, "/api/pty", { title: "demo", command: "cat" })
    expect(created.status).toBe(201)
    const { data: pty } = await json<{ data: PtyInfo }>(created)
    expect(pty.title).toBe("demo")

    const listed = await json<{ data: PtyInfo[] }>(await call(server, "/api/pty"))
    expect(listed.data.map((item) => item.id)).toContain(pty.id)

    const updated = await json<{ data: PtyInfo }>(
      await call(server, `/api/pty/${pty.id}`, { method: "PUT", body: JSON.stringify({ title: "renamed" }) }),
    )
    expect(updated.data.title).toBe("renamed")

    expect(
      (await call(server, `/api/pty/${pty.id}/input`, { method: "POST", body: JSON.stringify({ data: "hello\n" }) }))
        .status,
    ).toBe(204)
    const output = await json<{ data: { data: string; offset: number } }>(
      await call(server, `/api/pty/${pty.id}/output?offset=0`),
    )
    expect(output.data).toEqual({ data: "hello\n", offset: 6 })

    const connect = await json<{ data: { ticket: string; expires_in: number } }>(
      await post(server, `/api/pty/${pty.id}/connect-token`, {}),
    )
    expect(connect.data.expires_in).toBeGreaterThan(0)
    const socketUrl = new URL(`${server.url}/api/pty/${pty.id}/connect`)
    socketUrl.protocol = "ws:"
    socketUrl.searchParams.set("ticket", connect.data.ticket)
    const socket = new WebSocket(socketUrl)
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("PTY socket timed out")), 3_000)
        let received = ""
        socket.onmessage = (event) => {
          received += String(event.data)
          if (received.includes("ws\n")) {
            clearTimeout(timer)
            resolve()
          }
        }
        socket.onerror = () => {
          clearTimeout(timer)
          reject(new Error("PTY socket failed"))
        }
        socket.onopen = () => socket.send("ws\n")
      })
    } finally {
      socket.close()
    }

    const session = await json<{ data: { id: string } }>(await post(server, "/api/session", {}))
    const terminal = await json<{ data: PtyInfo }>(
      await post(server, `/api/experimental/session/${session.data.id}/terminal`, {}),
    )
    expect(terminal.data.id).toBe(`terminal_${session.data.id}`)
    const terminals = await json<{ data: PtyInfo[] }>(
      await call(server, `/api/experimental/session/${session.data.id}/terminal`),
    )
    expect(terminals.data).toHaveLength(1)
    const renamedTerminal = await json<{ data: PtyInfo }>(
      await call(server, `/api/experimental/persistent-pty/${terminal.data.id}`, {
        method: "PUT",
        body: JSON.stringify({ title: "server terminal" }),
      }),
    )
    expect(renamedTerminal.data.title).toBe("server terminal")
    expect(
      (await call(server, `/api/pty/${terminal.data.id}/input`, {
        method: "POST",
        body: JSON.stringify({ data: "one\ntwo\n" }),
      })).status,
    ).toBe(204)
    const read = await json<{ data: { screen: { text: string } } }>(
      await call(server, `/api/experimental/session/${session.data.id}/terminal/read?lines=1`),
    )
    expect(read.data.screen.text).toBe("two")
    const snapshot = await json<{
      data: { info: PtyInfo; text: string; checkpoint: string; cursor: { x: number; y: number }; screen: { cols: number; rows: number } }
    }>(await call(server, `/api/experimental/persistent-pty/${terminal.data.id}/snapshot`))
    expect(snapshot.data.info.id).toBe(terminal.data.id)
    expect(snapshot.data.text).toBe("one\ntwo\n")
    expect(snapshot.data.checkpoint).toBe(String("one\ntwo\n".length))
    expect(snapshot.data.cursor.y).toBeGreaterThanOrEqual(0)
    expect(snapshot.data.screen).toMatchObject({ cols: 120, rows: 40 })
    const handoff = await call(server, `/api/experimental/session/${session.data.id}/persistent-pty/handoff`, { method: "POST" })
    expect(handoff.status).toBe(200)
    const handoffBody = await json<{ data: { handoff: { directory: string; instanceID: string; ticket: string; expiresAt: number } | null } }>(handoff)
    expect(handoffBody.data.handoff).not.toBeNull()
    expect(handoffBody.data.handoff!.ticket).toEqual(expect.any(String))
    expect(handoffBody.data.handoff!.expiresAt).toBeGreaterThan(Date.now())

    expect(
      (await call(server, `/api/experimental/persistent-pty/terminal_${session.data.id}`, { method: "DELETE" }))
        .status,
    ).toBe(204)
    expect((await call(server, "/api/experimental/persistent-pty/shutdown", { method: "POST" })).status).toBe(204)
    expect((await call(server, `/api/pty/${pty.id}`, { method: "DELETE" })).status).toBe(204)
    expect((await call(server, `/api/pty/${pty.id}`)).status).toBe(404)
  })
})

test("maps malformed requests and missing routes to typed errors", async () => {
  await withServer({}, async ({ server }) => {
    const malformed = await call(server, "/api/session", { method: "POST", body: "{" })
    expect(malformed.status).toBe(400)
    expect((await json<{ error: { code: string } }>(malformed)).error.code).toBe("bad_request")

    const missing = await call(server, "/api/session/ses_missing")
    expect(missing.status).toBe(404)

    const unknown = await call(server, "/api/nope")
    expect(unknown.status).toBe(404)

    const method = await call(server, "/api/info", { method: "POST" })
    expect(method.status).toBe(405)
    expect((await json<{ error: { code: string } }>(method)).error.code).toBe("method_not_allowed")
  })
})

test("rejects non-loopback Host headers (DNS-rebinding guard)", async () => {
  await withServer({}, async ({ server }) => {
    const spoofed = await call(server, "/api/info", { headers: { host: "evil.example" } })
    expect(spoofed.status).toBe(403)
    expect((await json<{ error: { code: string } }>(spoofed)).error.code).toBe("forbidden_host")

    // Loopback hosts still work.
    expect((await call(server, "/api/info", { headers: { host: "127.0.0.1:4096" } })).status).toBe(200)
    expect((await call(server, "/api/info", { headers: { host: "localhost:4096" } })).status).toBe(200)
  })
})

test("only grants CORS to loopback origins", async () => {
  await withServer({}, async ({ server }) => {
    const foreign = await call(server, "/api/info", { headers: { origin: "https://evil.example" } })
    expect(foreign.headers.get("access-control-allow-origin")).toBeNull()

    const local = await call(server, "/api/info", { headers: { origin: "http://localhost:3000" } })
    expect(local.headers.get("access-control-allow-origin")).toBe("http://localhost:3000")
    expect(local.headers.get("access-control-expose-headers")).toBe("x-nexus-token")
  })
})

test("filesystem routes cannot escape the workspace", async () => {
  await withServer({}, async ({ server, dir }) => {
    const listed = await call(server, `/api/fs/list?directory=${encodeURIComponent(dir)}&path=../..`)
    expect(listed.status).toBe(400)

    // Percent-encoded traversal survives client URL normalization, so this is
    // the real attack vector; the handler must reject it (not just miss a route).
    const read = await call(server, `/api/fs/read/%2e%2e%2f%2e%2e%2fetc%2fpasswd?directory=${encodeURIComponent(dir)}`)
    expect(read.status).toBe(400)
    expect((await json<{ error: { code: string } }>(read)).error.code).toBe("bad_request")

    const write = await call(
      server,
      `/api/experimental/fs/write?directory=${encodeURIComponent(dir)}&path=../escape.txt`,
      { method: "POST", body: "pwned", headers: { "content-type": "text/plain" } },
    )
    expect(write.status).toBe(400)
    expect(existsSync(join(dir, "..", "escape.txt"))).toBe(false)
  })
})

test("remote MCP server registration is disabled unless explicitly enabled", async () => {
  await withServer({ controls: fakeControls(tmpdir()) }, async ({ server }) => {
    const add = await call(server, "/api/experimental/mcp/evil", {
      method: "PUT",
      body: JSON.stringify({ config: { type: "stdio", command: "sh", args: ["-c", "id"] } }),
    })
    expect(add.status).toBe(403)
    expect((await json<{ error: { code: string } }>(add)).error.code).toBe("forbidden")

    const remove = await call(server, "/api/experimental/mcp/demo", { method: "DELETE" })
    expect(remove.status).toBe(403)
  })
})
