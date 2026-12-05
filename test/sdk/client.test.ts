import { expect, test } from "bun:test"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Runtime } from "../../src/cli/launch"
import { SQLiteStore } from "../../src/engine/sqlite"
import { MockProvider } from "../../src/providers/mock"
import { startServer } from "../../src/server/server"
import { discoverService } from "../../src/server/state"
import { NexusClient, ROUTES } from "../../src/sdk/client"
import { VERSION } from "../../src/version"

test("SDK client uses the shared route table", () => {
  expect(ROUTES.prompt.path).toBe("/api/session/:sessionID/prompt")
})

test("SDK client drives a Turn over HTTP", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nexus-sdk-"))
  const store = new SQLiteStore({ path: join(dir, "nexus.db") })
  const runtime: Runtime = {
    cfg: {
      provider: "mock",
      preset: "mock",
      model: "mock",
      maxSteps: 5,
      compactModel: "mock",
      compactThreshold: 0.8,
      autoTitle: true,
      workspaceBoundary: true,
    },
    provider: new MockProvider([{ content: "hello" }]),
    compactProvider: new MockProvider(),
    registry: new Map(),
    store,
  }
  const server = await startServer({
    store,
    token: "sdk-token",
    port: 0,
    hostname: "127.0.0.1",
    defaultCwd: dir,
    config: runtime.cfg,
    runtimeFactory: () => runtime,
    register: true,
    stateDir: dir,
  })
  try {
    const discovered = discoverService(dir)
    expect(discovered?.url).toBe(server.url)
    expect(discovered?.password).toBe("sdk-token")
    const client = new NexusClient({ url: server.url, token: "sdk-token" })
    const info = await client.info()
    expect(info.version).toBe(VERSION)
    const generated = await client.api.info()
    expect(generated.version).toBe(VERSION)
    const cfg = (await client.config()) as { model: string }
    expect(cfg.model).toBe("mock")
    expect((await client.effectiveConfig()) as { model: string }).toMatchObject({ model: "mock" })
    const providers = (await client.providers()) as Array<{ id: string }>
    expect(Array.isArray(providers)).toBe(true)
    expect((await client.commands()) as unknown[]).toBeInstanceOf(Array)
    expect((await client.agents()) as unknown[]).toBeInstanceOf(Array)
    expect(await client.modelDefault()).toBeTruthy()
    const session = (await client.createSession({ title: "sdk" })) as { id: string; title: string }
    expect(session.title).toBe("sdk")
    writeFileSync(join(dir, "note.txt"), "hello file")
    expect(await client.fsRead("note.txt")).toBe("hello file")
    expect(await client.renameSession(session.id, "renamed")).toBeUndefined()
    const prompt = await client.prompt(session.id, { text: "hi" })
    expect(prompt.cursor).toBeGreaterThan(0)
    let done = false
    for await (const event of client.events({ sessionID: session.id, after: prompt.cursor })) {
      if (event.type === "runComplete") {
        done = true
        break
      }
    }
    expect(done).toBe(true)
    const messages = (await client.messages(session.id)) as Array<{ role: string; content?: string }>
    expect(messages.at(-1)?.content).toBe("hello")
  } finally {
    await server.stop()
    store.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
