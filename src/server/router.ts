import { randomUUID } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { basename, dirname, join, relative, resolve, sep } from "node:path"
import type { NexusConfig } from "../cli/config"
import { hasResolvableKey, loadConfig, saveConfig } from "../cli/config"
import { setCredential } from "../cli/credentials"
import { createProvider } from "../providers"
import { advertiseTools, type AgentMode } from "../engine/mode"
import type { PermissionReply } from "../engine/permission"
import type { ImagePart, PtyCreateOptions, PtyInfo, QuestionAnswer, ToolDefinition } from "../engine/types"
import { getModelInfo, listModels } from "../providers/catalog"
import { PRESETS, getPreset, type Preset } from "../providers/presets"
import { hostHeaderAllowed, isLoopbackHostname, resolveWithinBase } from "../security"
import { discoverSkills, skillRoots } from "../skills"
import { defaultTools } from "../tools"
import { allFiles } from "../tools/walk"
import { authorized } from "./auth"
import { ROUTES, type RouteName } from "./contract"
import { ApiError, badGateway, badRequest, notFound, unavailable, unauthorized } from "./errors"
import type { PtyTicketStore } from "./pty-ticket"
import type { PromptInput, SessionService, SessionView } from "./service"
import { SERVER_VERSION } from "./state"
import { eventStream } from "./sse"

const EXPOSED_HEADERS = "x-nexus-token"
const ALLOWED_HEADERS = "authorization,content-type,x-nexus-token"
const ALLOWED_METHODS = "GET,POST,PUT,PATCH,DELETE,OPTIONS"

/**
 * CORS is limited to loopback origins. The local server is same-machine only,
 * so no third-party page should be able to read its responses. `*` would let
 * any website drive the API and exfiltrate the token it just learned.
 */
function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = { vary: "Origin" }
  if (origin) {
    try {
      if (isLoopbackHostname(new URL(origin).hostname)) {
        headers["access-control-allow-origin"] = origin
        headers["access-control-allow-methods"] = ALLOWED_METHODS
        headers["access-control-allow-headers"] = ALLOWED_HEADERS
        headers["access-control-expose-headers"] = EXPOSED_HEADERS
      }
    } catch {
      /* malformed origin: no CORS grant */
    }
  }
  return headers
}

const SECRET_KEY = /(api[-_]?key|token|secret|password|authorization|cookie)/i

function redact(value: unknown, key = ""): unknown {
  if (Array.isArray(value)) return value.map((item) => redact(item))
  if (!value || typeof value !== "object") return value
  if (SECRET_KEY.test(key) || key === "headers" || key === "env") return "[redacted]"
  const out: Record<string, unknown> = {}
  for (const [name, item] of Object.entries(value as Record<string, unknown>)) {
    out[name] = redact(item, name)
  }
  return out
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  })
}

function data<T>(value: T, status = 200): Response {
  return json({ data: value }, status)
}

function list<T>(value: T[]): Response {
  return json({ data: value, cursor: {} })
}

function noContent(): Response {
  return new Response(null, { status: 204 })
}

function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    const headers: Record<string, string> = {}
    if (error.status === 401) headers["www-authenticate"] = "Bearer"
    return new Response(JSON.stringify({ error: { code: error.code, message: error.message } }), {
      status: error.status,
      headers: { "content-type": "application/json; charset=utf-8", ...headers },
    })
  }
  const message = error instanceof Error ? error.message : String(error)
  return json({ error: { code: "internal", message } }, 500)
}

function withCors(response: Response, origin: string | null): Response {
  for (const [key, value] of Object.entries(corsHeaders(origin))) response.headers.set(key, value)
  return response
}

/**
 * True when a provider failed because the model id is unavailable rather than
 * because the key, network, or quota is wrong. Only these are worth retrying
 * against the next suggested model.
 */
function isMissingModelError(message: string): boolean {
  return (
    /\b404\b/.test(message) ||
    /NOT_FOUND/i.test(message) ||
    /not found/i.test(message) ||
    /no longer available/i.test(message) ||
    /does not exist/i.test(message) ||
    /unsupported model/i.test(message) ||
    /unknown model/i.test(message)
  )
}

const MAX_BODY_BYTES = 4_000_000

async function body(req: Request): Promise<Record<string, unknown>> {
  // Reject oversized bodies from the declared length before buffering, and
  // again after reading in case the header lied or was chunked.
  const declared = Number(req.headers.get("content-length") ?? "0")
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw badRequest("request body is too large")
  const text = await req.text()
  if (!text.trim()) return {}
  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) throw badRequest("request body is too large")
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw badRequest("invalid JSON body")
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw badRequest("JSON body must be an object")
  }
  return parsed as Record<string, unknown>
}

function stringField(input: Record<string, unknown>, key: string, required = true): string | undefined {
  const value = input[key]
  if (value === undefined || value === null) {
    if (required) throw badRequest(`${key} is required`)
    return undefined
  }
  if (typeof value !== "string") throw badRequest(`${key} must be a string`)
  return value
}

function positiveInt(value: string | null, fallback: number, max = 500): number {
  if (value === null || value === "") return fallback
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 1) throw badRequest("limit must be a positive number")
  return Math.min(Math.floor(parsed), max)
}

function cursor(value: string | null): number {
  if (value === null || value === "") return 0
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) throw badRequest("after must be a non-negative cursor")
  return Math.floor(parsed)
}

function locationDirectory(url: URL, fallback: string): string {
  const value =
    url.searchParams.get("location[directory]") ??
    url.searchParams.get("directory") ??
    url.searchParams.get("location") ??
    "."
  return resolve(fallback, value)
}

function located(directory: string, value: unknown, status = 200): Response {
  return json({ location: { directory }, data: value }, status)
}

function stringArray(input: Record<string, unknown>, key: string): string[] | undefined {
  const value = input[key]
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw badRequest(`${key} must be an array of strings`)
  }
  return value as string[]
}

function stringMap(input: Record<string, unknown>, key: string): Record<string, string> | undefined {
  const value = input[key]
  if (value === undefined) return undefined
  if (!value || typeof value !== "object" || Array.isArray(value)) throw badRequest(`${key} must be an object`)
  for (const item of Object.values(value)) {
    if (typeof item !== "string") throw badRequest(`${key} values must be strings`)
  }
  return value as Record<string, string>
}

function fsEntryPath(base: string, full: string): string {
  return relative(base, full).split(sep).join("/")
}

/** Resolve a request path inside base, or fail with a 400. */
function containedPath(base: string, target: string): string {
  const full = resolveWithinBase(base, target)
  if (!full) throw badRequest(`path escapes the workspace: ${target}`)
  return full
}

function listDirectory(base: string, path?: string): Array<{ path: string; type: "file" | "directory" }> {
  const dir = containedPath(base, path ?? ".")
  if (!existsSync(dir)) throw notFound(`directory ${dir} not found`)
  if (!statSync(dir).isDirectory()) throw badRequest(`not a directory: ${dir}`)
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.name !== ".git")
    .map((entry) => ({
      path: fsEntryPath(base, join(dir, entry.name)),
      type: entry.isDirectory() ? ("directory" as const) : ("file" as const),
    }))
    .filter((entry) => entry.type === "file" || entry.type === "directory")
}

function walkDirectories(root: string, out: string[] = [], relativePath = ""): string[] {
  if (out.length >= 50_000) return out
  let entries
  try {
    entries = readdirSync(join(root, relativePath), { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules") continue
    const next = relativePath ? `${relativePath}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      out.push(next)
      walkDirectories(root, out, next)
    }
  }
  return out
}

function findEntries(
  base: string,
  query: string,
  type: "file" | "directory" | undefined,
  limit: number,
): Array<{ path: string; type: "file" | "directory" }> {
  const files = type === "directory" ? [] : allFiles(base)
  const dirs = type === "file" ? [] : walkDirectories(base)
  const needle = query.toLowerCase()
  return [
    ...files.map((path) => ({ path, type: "file" as const })),
    ...dirs.map((path) => ({ path, type: "directory" as const })),
  ]
    .filter((entry) => !needle || entry.path.toLowerCase().includes(needle))
    .slice(0, limit)
}

type ManagedPty = {
  list(): PtyInfo[]
  create(id: string, opts?: PtyCreateOptions): PtyInfo
  get(id: string): PtyInfo | undefined
  update(id: string, opts: { title?: string; rows?: number; cols?: number }): PtyInfo
  write(id: string, data: string): void
  output(id: string, offset?: number): { data: string; offset: number }
  remove(id: string): void
}

function managedPty(service: SessionService): ManagedPty {
  const pty = service.defaultWorkspace().controls?.pty as Partial<ManagedPty> | undefined
  if (
    !pty ||
    typeof pty.list !== "function" ||
    typeof pty.create !== "function" ||
    typeof pty.get !== "function" ||
    typeof pty.update !== "function" ||
    typeof pty.write !== "function" ||
    typeof pty.output !== "function" ||
    typeof pty.remove !== "function"
  ) {
    throw unavailable("PTY control is unavailable")
  }
  return pty as ManagedPty
}

function projectView(project: {
  id: string
  worktree: string
  vcs?: string
  name?: string
  icon?: Record<string, unknown>
  commands?: Record<string, unknown>
  updatedAt: string
}): Record<string, unknown> {
  return {
    id: project.id,
    canonical: project.worktree,
    name: project.name ?? basename(project.worktree),
    ...(project.vcs ? { vcs: project.vcs } : {}),
    ...(project.icon ? { icon: project.icon } : {}),
    ...(project.commands ? { commands: project.commands } : {}),
    time: { created: project.updatedAt, updated: project.updatedAt },
    sandboxes: [],
  }
}

function referenceList(cfg: NexusConfig, base: string): Array<Record<string, unknown>> {
  return (cfg.instructions ?? [])
    .filter((path) => !/^https?:\/\//i.test(path))
    .map((path) => {
      const full = resolve(base, path)
      return { name: basename(full), path: full, source: { type: "local", path: full } }
    })
}

function permissionReply(value: unknown): PermissionReply {
  if (value === true || value === "allow" || value === "once") return true
  if (value === "always") return "always"
  if (value === false || value === "deny" || value === "reject") return false
  throw badRequest("decision must be allow, deny, once, or always")
}

function providerInfo(preset: Preset, cfg: NexusConfig): Record<string, unknown> {
  const probe: NexusConfig = {
    ...cfg,
    preset: preset.id,
    provider: preset.adapter,
    baseUrl: preset.baseUrl,
  }
  return {
    id: preset.id,
    name: preset.label,
    adapter: preset.adapter,
    baseUrl: preset.baseUrl,
    models: preset.suggestedModels,
    requiresKey: preset.requiresKey,
    configured: preset.requiresKey ? hasResolvableKey(probe) : true,
  }
}

function agentList(cfg: NexusConfig): Array<Record<string, unknown>> {
  const builtins = (["build", "plan"] as const).map((mode) => ({
    id: mode,
    name: mode,
    mode,
    description: mode === "plan" ? "Read-only exploration and planning." : "Full tool access.",
    builtin: true,
  }))
  const custom = Object.entries(cfg.agents ?? {}).map(([id, agent]) => ({
    id,
    name: id,
    mode: agent.mode ?? "build",
    description: agent.description,
    model: agent.model,
    prompt: agent.prompt,
    tools: agent.tools,
    builtin: false,
  }))
  return [...builtins, ...custom]
}

function commandList(cfg: NexusConfig): Array<Record<string, unknown>> {
  return Object.entries(cfg.commands ?? {}).map(([name, command]) => {
    if (typeof command === "string") return { name, template: command }
    return {
      name,
      description: command.description,
      template: command.template,
      agent: command.agent,
      model: command.model,
    }
  })
}

function toolList(mode: AgentMode): ToolDefinition[] {
  return advertiseTools(new Map(defaultTools().map((tool) => [tool.name, tool])), mode)
}

function parseMode(value: string | null): AgentMode {
  if (value === null || value === "" || value === "build") return "build"
  if (value === "plan") return "plan"
  throw badRequest("mode must be plan or build")
}

export interface RouterInfo {
  version: string
  url: string
  pid: number
  startedAt: string
  [key: string]: unknown
}

export interface RouterOptions {
  service: SessionService
  token: string
  config?: NexusConfig
  defaultCwd?: string
  info?: () => RouterInfo
  tickets?: PtyTicketStore
  /** Extra non-loopback hosts accepted in the Host header (DNS-rebinding guard). */
  allowedHosts?: string[]
  /** Observe each accepted request (before dispatch), e.g. to learn the base URL. */
  onRequest?: (req: Request) => void
  /**
   * Allow registering/removing MCP servers over HTTP. Off by default because
   * an MCP server config spawns a process, so an HTTP caller would get RCE.
   */
  allowRemoteMcpConfig?: boolean
  /** Override global config and credentials paths for isolated clients/tests. */
  configPath?: string
  credentialsPath?: string
}

type Handler = (input: {
  req: Request
  url: URL
  params: Record<string, string>
}) => Promise<Response> | Response

interface CompiledRoute {
  name: RouteName
  method: string
  segments: string[]
  handler: Handler
}

function match(pathname: string, pattern: string): Record<string, string> | undefined {
  const actual = pathname.replace(/\/+$/, "").split("/").filter(Boolean)
  const expected = pattern.split("/").filter(Boolean)
  const params: Record<string, string> = {}
  for (let i = 0; i < expected.length; i++) {
    const part = expected[i]
    if (part === "*") {
      params["*"] = actual.slice(i).map(decodeURIComponent).join("/")
      return params
    }
    if (actual[i] === undefined) return undefined
    if (part.startsWith(":")) {
      params[part.slice(1)] = decodeURIComponent(actual[i])
    } else if (part !== actual[i]) {
      return undefined
    }
  }
  return actual.length === expected.length ? params : undefined
}

/**
 * Build the request handler for the local API. The handler is deliberately
 * framework-free so tests can drive it through a real Bun server.
 */
export function createRouter(options: RouterOptions): (req: Request) => Promise<Response> {
  const cfg = options.config ?? loadConfig()
  const liveCfg = () => options.config ?? loadConfig()
  const service = options.service
  const defaultCwd = options.defaultCwd ?? process.cwd()

  const handlers: Record<RouteName, Handler> = {
    info: () =>
      data(
        options.info?.() ?? {
          version: SERVER_VERSION,
          url: "",
          pid: process.pid,
          startedAt: new Date().toISOString(),
        },
      ),

    config: () => data(redact(liveCfg())),

    configUpdate: async ({ req }) => {
      const input = await body(req)
      const patch: Partial<NexusConfig> = {}
      const model = stringField(input, "model", false)
      if (model !== undefined && !model.trim()) throw badRequest("model must not be empty")
      const presetID = stringField(input, "preset", false)
      const provider = stringField(input, "provider", false)
      const baseUrl = stringField(input, "baseUrl", false)
      const apiKey = stringField(input, "apiKey", false)
      if (model) patch.model = model.trim()
      if (presetID) {
        const preset = getPreset(presetID)
        patch.preset = presetID
        patch.provider = preset?.adapter ?? provider ?? "openai-compatible"
        patch.baseUrl = preset?.baseUrl ?? baseUrl
        if (!patch.model && preset?.suggestedModels.length) patch.model = preset.suggestedModels[0]
      } else if (provider) patch.provider = provider
      if (baseUrl !== undefined) patch.baseUrl = baseUrl
      if (apiKey) {
        const id = presetID ?? options.config?.preset ?? loadConfig().preset
        setCredential(
          id,
          { apiKey, ...(baseUrl ? { baseUrl } : patch.baseUrl ? { baseUrl: patch.baseUrl } : {}) },
          options.credentialsPath,
        )
      }
      if (Object.keys(patch).length > 0) saveConfig(patch, options.configPath)
      if (apiKey || Object.keys(patch).length > 0) await service.reloadWorkspaces()
      return noContent()
    },

    providerVerify: async ({ req }) => {
      const input = await body(req)
      const presetID = stringField(input, "preset", true) as string
      const apiKey = stringField(input, "apiKey", true) as string
      const baseUrlInput = stringField(input, "baseUrl", false)
      const preset = getPreset(presetID) ?? (baseUrlInput ? { id: presetID, adapter: "openai-compatible" as const, baseUrl: baseUrlInput, requiresKey: true, suggestedModels: [] as string[] } : undefined)
      if (!preset) throw badRequest(`unknown preset: ${presetID}`)
      const baseUrl = baseUrlInput ?? ("baseUrl" in preset ? preset.baseUrl : undefined)
      const providerID = "adapter" in preset ? preset.adapter : "openai-compatible"
      const explicit = stringField(input, "model", false)
      // Providers retire model ids for new accounts without changing the preset.
      // Try the requested model first, then walk the suggested list, so a stale
      // id degrades to the next working model instead of failing the connection.
      const suggested = "suggestedModels" in preset ? preset.suggestedModels : []
      const fallback = providerID === "anthropic" ? "claude-3-5-haiku-latest" : "gpt-4o-mini"
      const candidates = explicit
        ? [explicit, ...suggested.filter((m) => m !== explicit)]
        : [...suggested, fallback]
      const models = candidates.length > 0 ? candidates : [fallback]

      let lastError: string | undefined
      for (const model of models) {
        try {
          const p = createProvider({ provider: providerID, preset: presetID, model, apiKey, baseUrl, maxTokens: 8, timeoutMs: 12_000 })
          let ok = false
          for await (const ev of p.stream([{ role: "user", content: "Reply with pong" }], [], { timeoutMs: 12_000 })) {
            if (ev.type === "token" || (ev.type === "done" && ev.content)) ok = true
            if (ev.type === "done") break
          }
          if (ok) return data({ ok: true, model })
          lastError = lastError ?? "no response from provider"
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e)
          lastError = message
          // Only a missing model is worth retrying; auth and network errors would
          // fail identically for every candidate.
          if (!isMissingModelError(message)) break
        }
      }
      return data({ ok: false, error: lastError ?? "no response from provider" })
    },

    providers: () => data(PRESETS.map((preset) => providerInfo(preset, liveCfg()))),

    provider: ({ params }) => {
      const preset = getPreset(params.providerID)
      if (!preset) throw notFound(`provider ${params.providerID} not found`)
      return data(providerInfo(preset, liveCfg()))
    },

    models: () => data(listModels()),

    modelDefault: () => {
      const model = liveCfg().model
      if (!model) return data(null)
      return data(getModelInfo(model))
    },

    agents: () => data(agentList(liveCfg())),

    commands: () => data(commandList(liveCfg())),

    skills: ({ url }) => {
      const directory = locationDirectory(url, defaultCwd)
      return located(directory, discoverSkills(skillRoots(directory)))
    },

    tools: ({ url }) => data(toolList(parseMode(url.searchParams.get("mode")))),

    location: ({ url }) => {
      const directory = locationDirectory(url, defaultCwd)
      const project = service.projectFor(directory)
      return data({
        directory,
        project: { id: project.id, directory: project.directory, canonical: project.canonical },
      })
    },

    locationReload: async () => {
      await service.reloadWorkspaces()
      return noContent()
    },

    debugLocations: () => data(service.workspaces()),

    debugEvict: ({ url }) => {
      service.evictWorkspace(locationDirectory(url, defaultCwd), url.searchParams.get("model") ?? undefined)
      return noContent()
    },

    fsList: ({ url }) => {
      const base = locationDirectory(url, defaultCwd)
      return located(base, listDirectory(base, url.searchParams.get("path") ?? undefined))
    },

    fsRead: ({ req, url, params }) => {
      const base = locationDirectory(url, defaultCwd)
      const full = containedPath(base, params["*"] ?? "")
      if (!existsSync(full)) throw notFound(`file ${full} not found`)
      const stat = statSync(full)
      if (!stat.isFile()) throw badRequest(`not a file: ${full}`)
      const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`
      const headers: Record<string, string> = {
        etag,
        "accept-ranges": "bytes",
        "cache-control": "no-cache",
      }
      if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers })
      const range = req.headers.get("range")
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
        if (!match) {
          return new Response(null, {
            status: 416,
            headers: { ...headers, "content-range": `bytes */${stat.size}` },
          })
        }
        const hasStart = match[1] !== ""
        const hasEnd = match[2] !== ""
        let start = hasStart ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]))
        let end = hasStart && hasEnd ? Number(match[2]) : stat.size - 1
        if (!hasStart && !hasEnd) {
          return new Response(null, {
            status: 416,
            headers: { ...headers, "content-range": `bytes */${stat.size}` },
          })
        }
        end = Math.min(end, stat.size - 1)
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= stat.size) {
          return new Response(null, {
            status: 416,
            headers: { ...headers, "content-range": `bytes */${stat.size}` },
          })
        }
        return new Response(Bun.file(full).slice(start, end + 1), {
          status: 206,
          headers: {
            ...headers,
            "content-range": `bytes ${start}-${end}/${stat.size}`,
            "content-length": String(end - start + 1),
          },
        })
      }
      return new Response(Bun.file(full), { headers })
    },

    fsFind: ({ url }) => {
      const base = locationDirectory(url, defaultCwd)
      const query = url.searchParams.get("query")
      if (query === null) throw badRequest("query is required")
      const typeRaw = url.searchParams.get("type")
      if (typeRaw !== null && typeRaw !== "file" && typeRaw !== "directory") {
        throw badRequest("type must be file or directory")
      }
      const limit = positiveInt(url.searchParams.get("limit"), 200, 10_000)
      return located(base, findEntries(base, query, typeRaw ?? undefined, limit))
    },

    fsWrite: async ({ req, url }) => {
      const base = locationDirectory(url, defaultCwd)
      const path = url.searchParams.get("path")
      if (!path) throw badRequest("path is required")
      const full = containedPath(base, path)
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, await req.text())
      return located(base, { path: full })
    },

    mcpList: ({ url }) => {
      const directory = locationDirectory(url, defaultCwd)
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp) throw unavailable("MCP control is unavailable")
      const servers = mcp.status().map((server) => ({
        name: server.name,
        status: server.connected
          ? { status: "connected" }
          : server.error
            ? { status: "failed", error: server.error }
            : { status: "pending" },
      }))
      return located(directory, servers)
    },

    mcpAdd: async ({ req, url, params }) => {
      // Registering an MCP server spawns its configured command; an HTTP caller
      // must never get that for free. Require an explicit opt-in.
      if (!options.allowRemoteMcpConfig) {
        throw new ApiError(403, "forbidden", "remote MCP server registration is disabled")
      }
      const directory = locationDirectory(url, defaultCwd)
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp?.add) throw unavailable("MCP control is unavailable")
      const input = await body(req)
      const config = input.config
      if (!config || typeof config !== "object" || Array.isArray(config)) {
        throw badRequest("config must be an object")
      }
      try {
        await mcp.add(params.server, config)
      } catch (error) {
        throw badGateway(error instanceof Error ? error.message : String(error))
      }
      return noContent()
    },

    mcpRemove: async ({ url, params }) => {
      if (!options.allowRemoteMcpConfig) {
        throw new ApiError(403, "forbidden", "remote MCP server registration is disabled")
      }
      const directory = locationDirectory(url, defaultCwd)
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp?.remove) throw unavailable("MCP control is unavailable")
      if (!mcp.status().some((server) => server.name === params.server)) {
        throw notFound(`MCP server ${params.server} not found`)
      }
      try {
        await mcp.remove(params.server)
      } catch (error) {
        throw badGateway(error instanceof Error ? error.message : String(error))
      }
      return noContent()
    },

    mcpConnect: async ({ url, params }) => {
      const directory = locationDirectory(url, defaultCwd)
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp) throw unavailable("MCP control is unavailable")
      if (!mcp.status().some((server) => server.name === params.server)) {
        throw notFound(`MCP server ${params.server} not found`)
      }
      try {
        await mcp.connect(params.server)
      } catch (error) {
        throw badGateway(error instanceof Error ? error.message : String(error))
      }
      return noContent()
    },

    mcpDisconnect: async ({ url, params }) => {
      const directory = locationDirectory(url, defaultCwd)
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp) throw unavailable("MCP control is unavailable")
      if (!mcp.status().some((server) => server.name === params.server)) {
        throw notFound(`MCP server ${params.server} not found`)
      }
      try {
        await mcp.disconnect(params.server)
      } catch (error) {
        throw badGateway(error instanceof Error ? error.message : String(error))
      }
      return noContent()
    },

    mcpResources: async ({ url }) => {
      const directory = locationDirectory(url, defaultCwd)
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp) throw unavailable("MCP control is unavailable")
      return located(directory, { resources: await mcp.resources(), templates: [] })
    },

    mcpResourceRead: async ({ url, params }) => {
      const directory = locationDirectory(url, defaultCwd)
      const uri = url.searchParams.get("uri")
      if (!uri) throw badRequest("uri is required")
      const mcp = service.workspace(directory).controls?.mcp
      if (!mcp) throw unavailable("MCP control is unavailable")
      try {
        return located(directory, await mcp.readResource(params.server, uri))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (/not found|unknown server/i.test(message)) throw notFound(message)
        throw error
      }
    },

    ptyList: ({ url }) => located(locationDirectory(url, defaultCwd), managedPty(service).list()),

    ptyCreate: async ({ req, url }) => {
      const base = locationDirectory(url, defaultCwd)
      const input = await body(req)
      const cwd = stringField(input, "cwd", false)
      const command = stringField(input, "command", false)
      const title = stringField(input, "title", false)
      const args = stringArray(input, "args")
      const env = stringMap(input, "env")
      const info = managedPty(service).create(`pty_${randomUUID()}`, {
        cwd: resolve(base, cwd ?? "."),
        ...(command ? { command } : {}),
        ...(args ? { args } : {}),
        ...(title ? { title } : {}),
        ...(env ? { env } : {}),
      })
      return located(base, info, 201)
    },

    ptyGet: ({ url, params }) => {
      const base = locationDirectory(url, defaultCwd)
      const info = managedPty(service).get(params.ptyID)
      if (!info) throw notFound(`pty ${params.ptyID} not found`)
      return located(base, info)
    },

    ptyUpdate: async ({ req, url, params }) => {
      const base = locationDirectory(url, defaultCwd)
      const input = await body(req)
      const title = stringField(input, "title", false)
      const size = input.size as { rows?: unknown; cols?: unknown } | undefined
      if (size !== undefined && (!size || typeof size !== "object")) throw badRequest("size must be an object")
      const rows = typeof size?.rows === "number" && size.rows > 0 ? Math.floor(size.rows) : undefined
      const cols = typeof size?.cols === "number" && size.cols > 0 ? Math.floor(size.cols) : undefined
      try {
        return located(base, managedPty(service).update(params.ptyID, { ...(title ? { title } : {}), rows, cols }))
      } catch (error) {
        if (/not found/.test(error instanceof Error ? error.message : "")) throw notFound(`pty ${params.ptyID} not found`)
        throw error
      }
    },

    ptyRemove: ({ params }) => {
      const control = managedPty(service)
      if (!control.get(params.ptyID)) throw notFound(`pty ${params.ptyID} not found`)
      control.remove(params.ptyID)
      return noContent()
    },

    ptyInput: async ({ req, params }) => {
      const input = await body(req)
      const data = stringField(input, "data")
      try {
        managedPty(service).write(params.ptyID, data!)
      } catch (error) {
        if (/not found|not running/.test(error instanceof Error ? error.message : "")) {
          throw notFound(`pty ${params.ptyID} not found or exited`)
        }
        throw error
      }
      return noContent()
    },

    ptyOutput: ({ url, params }) => {
      const base = locationDirectory(url, defaultCwd)
      try {
        return located(base, managedPty(service).output(params.ptyID, cursor(url.searchParams.get("offset"))))
      } catch (error) {
        if (/not found/.test(error instanceof Error ? error.message : "")) throw notFound(`pty ${params.ptyID} not found`)
        throw error
      }
    },

    ptyConnectToken: ({ params }) => {
      if (!options.tickets) throw unavailable("PTY connect tickets are unavailable")
      if (!managedPty(service).get(params.ptyID)) throw notFound(`pty ${params.ptyID} not found`)
      return data(options.tickets.issue(params.ptyID))
    },

    ptyConnect: () => new Response("upgrade required", { status: 426 }),

    persistentPtyConnectToken: ({ params }) => {
      if (!options.tickets) throw unavailable("PTY connect tickets are unavailable")
      if (!managedPty(service).get(params.ptyID)) throw notFound(`pty ${params.ptyID} not found`)
      return data(options.tickets.issue(params.ptyID))
    },

    persistentPtyConnect: () => new Response("upgrade required", { status: 426 }),

    persistentPtyList: ({ params }) => {
      const info = managedPty(service).get(`terminal_${params.sessionID}`)
      return data(info ? [info] : [])
    },

    persistentPtyRead: ({ url, params }) => {
      const control = managedPty(service)
      const ptyID = `terminal_${params.sessionID}`
      const info = control.get(ptyID)
      if (!info || !control.output) return data(null)
      const lines = positiveInt(url.searchParams.get("lines"), 0, 65_535)
      const snap = (control as { snapshot?: (id: string) => { text: string; cols: number; rows: number; cursor: { x: number; y: number } } }).snapshot?.(ptyID)
      let text = snap?.text ?? control.output(ptyID, 0).data
      if (lines > 0) {
        const rows = text.endsWith("\n") ? text.slice(0, -1).split("\n") : text.split("\n")
        text = rows.slice(-lines).join("\n")
      }
      return data({
        ptyID,
        title: info.title,
        cwd: info.cwd,
        foregroundProcess: null,
        screen: { text, cols: snap?.cols ?? 120, rows: snap?.rows ?? 40, cursor: snap?.cursor ?? { x: 0, y: 0 } },
      })
    },

    persistentPtyShutdown: () => {
      const control = managedPty(service)
      for (const item of control.list?.() ?? []) {
        if (item.id.startsWith("terminal_")) control.remove?.(item.id)
      }
      return noContent()
    },

    persistentPtyHandoff: async ({ params }) => {
      const control = managedPty(service)
      const ptyID = `terminal_${params.sessionID}`
      const info = control.get(ptyID)
      const handoff = options.tickets
        ? {
            directory: info?.cwd ?? ".",
            instanceID: String(process.pid),
            ticket: options.tickets.issue(ptyID).ticket,
            expiresAt: Date.now() + 30_000,
          }
        : null
      return data({ handoff })
    },

    persistentPtyCreate: async ({ req, params }) => {
      const session = service.get(params.sessionID)
      const input = await body(req)
      const command = stringField(input, "command", false)
      const title = stringField(input, "title", false)
      const args = stringArray(input, "args")
      const env = stringMap(input, "env")
      const info = managedPty(service).create(`terminal_${params.sessionID}`, {
        cwd: session.cwd,
        ...(command ? { command } : {}),
        ...(args ? { args } : {}),
        ...(title ? { title } : {}),
        ...(env ? { env } : {}),
      })
      return data(info, 201)
    },

    persistentPtyGet: ({ params }) => {
      const info = managedPty(service).get(params.ptyID)
      if (!info) throw notFound(`pty ${params.ptyID} not found`)
      return data(info)
    },

    persistentPtySnapshot: ({ url, params }) => {
      const info = managedPty(service).get(params.ptyID)
      if (!info) throw notFound(`pty ${params.ptyID} not found`)
      const control = managedPty(service) as { output?: (id: string, offset?: number) => { data: string; offset: number }; snapshot?: (id: string) => { text: string; cols: number; rows: number; cursor: { x: number; y: number }; checkpoint: string } }
      const snap = control.snapshot?.(params.ptyID)
      const output = control.output?.(params.ptyID, 0)
      return located(locationDirectory(url, defaultCwd), {
        info,
        text: snap?.text ?? output?.data ?? "",
        screen: snap ? { text: snap.text, cols: snap.cols, rows: snap.rows, cursor: snap.cursor } : { text: output?.data ?? "", cols: 120, rows: 40, cursor: { x: 0, y: 0 } },
        checkpoint: snap?.checkpoint ?? String((output?.data ?? "").length),
        cursor: snap?.cursor ?? { x: 0, y: 0 },
      })
    },

    persistentPtyUpdate: async ({ req, params }) => {
      const input = await body(req)
      const title = stringField(input, "title", false)
      const size = input.size as { rows?: unknown; cols?: unknown } | undefined
      if (size !== undefined && (!size || typeof size !== "object")) throw badRequest("size must be an object")
      const rows = typeof size?.rows === "number" && size.rows > 0 ? Math.floor(size.rows) : undefined
      const cols = typeof size?.cols === "number" && size.cols > 0 ? Math.floor(size.cols) : undefined
      try {
        return data(managedPty(service).update(params.ptyID, { ...(title ? { title } : {}), rows, cols }))
      } catch (error) {
        if (/not found/.test(error instanceof Error ? error.message : "")) throw notFound(`pty ${params.ptyID} not found`)
        throw error
      }
    },

    persistentPtyRemove: ({ params }) => {
      const control = managedPty(service)
      if (!control.get(params.ptyID)) throw notFound(`pty ${params.ptyID} not found`)
      control.remove(params.ptyID)
      return noContent()
    },

    pluginList: ({ url }) => data(service.pluginInfo(locationDirectory(url, defaultCwd))),

    pluginCheck: async ({ url }) => {
      const directory = locationDirectory(url, defaultCwd)
      await service.reloadWorkspaces()
      return data(service.pluginInfo(directory))
    },

    pluginUpdate: async ({ url }) => {
      const directory = locationDirectory(url, defaultCwd)
      await service.reloadWorkspaces()
      return data(service.pluginInfo(directory))
    },

    projectList: () => data(service.listProjects().map(projectView)),

    projectUpdate: async ({ req, params }) => {
      const input = await body(req)
      const canonical = stringField(input, "canonical", false)
      const name = stringField(input, "name", false)
      const iconRaw = input.icon
      const commandsRaw = input.commands
      if (iconRaw !== undefined && (!iconRaw || typeof iconRaw !== "object" || Array.isArray(iconRaw))) {
        throw badRequest("icon must be an object")
      }
      if (
        commandsRaw !== undefined &&
        (!commandsRaw || typeof commandsRaw !== "object" || Array.isArray(commandsRaw))
      ) {
        throw badRequest("commands must be an object")
      }
      if (canonical === undefined && name === undefined && iconRaw === undefined && commandsRaw === undefined) {
        throw badRequest("canonical, name, icon, or commands is required")
      }
      return data(
        projectView(
          service.updateProject(params.projectID, {
            ...(canonical !== undefined ? { canonical } : {}),
            ...(name !== undefined ? { name } : {}),
            ...(iconRaw !== undefined ? { icon: iconRaw as Record<string, unknown> } : {}),
            ...(commandsRaw !== undefined ? { commands: commandsRaw as Record<string, unknown> } : {}),
          }),
        ),
      )
    },

    referenceList: ({ url }) => data(referenceList(cfg, locationDirectory(url, defaultCwd))),

    formList: () => data(service.pendingForms()),

    generate: async ({ req }) => {
      const input = await body(req)
      const prompt = stringField(input, "prompt")
      const model = stringField(input, "model", false)
      return data({ text: await service.generate({ prompt: prompt!, ...(model ? { model } : {}) }) })
    },

    sessions: ({ url }) => {
      const search = url.searchParams.get("search") ?? url.searchParams.get("q") ?? undefined
      const limit = positiveInt(url.searchParams.get("limit"), 50)
      return list<SessionView>(service.list(search || undefined, limit))
    },

    sessionCreate: async ({ req }) => {
      const input = await body(req)
      const cwd = stringField(input, "cwd", false)
      const model = stringField(input, "model", false)
      const provider = stringField(input, "provider", false)
      const title = stringField(input, "title", false)
      return data(
        service.create({
          ...(cwd ? { cwd } : {}),
          ...(model ? { model } : {}),
          ...(provider ? { provider } : {}),
          ...(title ? { title } : {}),
        }),
        201,
      )
    },

    sessionImport: async ({ req }) => {
      const result = service.importSession(await body(req))
      return data(result, result.imported ? 201 : 200)
    },

    session: ({ params }) => data(service.get(params.sessionID)),

    sessionRevert: async ({ req, params }) => {
      const input = await body(req)
      const messageID = stringField(input, "messageID", false)
      return data(service.revert(params.sessionID, messageID))
    },

    sessionFork: async ({ req, params }) => {
      const input = await body(req)
      const messageID = stringField(input, "messageID", false)
      const title = stringField(input, "title", false)
      return data(service.fork(params.sessionID, messageID, title), 201)
    },

    sessionExport: ({ params }) => data(service.exportSession(params.sessionID)),

    sessionUsage: ({ params }) => data(service.usage(params.sessionID)),

    sessionUpdate: async ({ req, params }) => {
      const input = await body(req)
      const title = stringField(input, "title", false)
      const model = stringField(input, "model", false)
      const provider = stringField(input, "provider", false)
      if (title === undefined && model === undefined && provider === undefined) {
        throw badRequest("title, model, or provider is required")
      }
      service.update(params.sessionID, {
        ...(title !== undefined ? { title } : {}),
        ...(model !== undefined ? { model } : {}),
        ...(provider !== undefined ? { provider } : {}),
      })
      return noContent()
    },

    sessionDelete: ({ params }) => {
      service.remove(params.sessionID)
      return noContent()
    },

    messages: ({ url, params }) => {
      const limit = positiveInt(url.searchParams.get("limit"), 0, 10_000)
      return list(service.messages(params.sessionID, limit || undefined))
    },

    prompt: async ({ req, params }) => {
      const input = await body(req)
      const text = stringField(input, "text")
      const images = input.images
      if (images !== undefined && !Array.isArray(images)) throw badRequest("images must be an array")
      const autoApprove = input.autoApprove === true || input.yes === true
      const modeRaw = stringField(input, "mode", false)
      const mode = modeRaw ? parseMode(modeRaw) : undefined
      const model = stringField(input, "model", false)
      const skills = input.skills
      if (skills !== undefined && !Array.isArray(skills)) throw badRequest("skills must be an array")
      const agent = input.agent
      if (agent !== undefined && (!agent || typeof agent !== "object" || Array.isArray(agent))) {
        throw badRequest("agent must be an object")
      }
      const result = service.prompt(params.sessionID, {
        text: text!,
        ...(images ? { images: images as ImagePart[] } : {}),
        ...(autoApprove ? { autoApprove: true } : {}),
        ...(mode ? { mode } : {}),
        ...(model !== undefined ? { model } : {}),
        ...(skills ? { skills: skills as PromptInput["skills"] } : {}),
        ...(agent ? { agent: agent as PromptInput["agent"] } : {}),
      })
      return data({ ...result.message, cursor: result.cursor }, result.queued ? 202 : 200)
    },

    interrupt: ({ params }) => {
      service.interrupt(params.sessionID)
      return noContent()
    },

    permissions: ({ params }) => data(service.pendingPermissions(params.sessionID)),

    permissionReply: async ({ req, params }) => {
      const input = await body(req)
      const decision = permissionReply(input.decision ?? input.reply)
      service.replyPermission(params.sessionID, params.requestID, decision)
      return noContent()
    },

    questions: ({ params }) => data(service.pendingQuestions(params.sessionID)),

    questionReply: async ({ req, params }) => {
      const input = await body(req)
      if (!Array.isArray(input.answers)) throw badRequest("answers must be an array")
      for (const answer of input.answers) {
        if (
          !answer ||
          typeof answer !== "object" ||
          typeof (answer as QuestionAnswer).header !== "string" ||
          typeof (answer as QuestionAnswer).question !== "string" ||
          typeof (answer as QuestionAnswer).answer !== "string"
        ) {
          throw badRequest("each answer requires header, question, and answer strings")
        }
      }
      service.replyQuestion(params.sessionID, params.requestID, input.answers as QuestionAnswer[])
      return noContent()
    },

    sessionEvents: ({ req, url, params }) => {
      return eventStream({
        initial: service.eventsAfter(params.sessionID, cursor(url.searchParams.get("after"))),
        follow: true,
        signal: req.signal,
        subscribe: service.subscribe.bind(service),
        sessionID: params.sessionID,
      })
    },

    events: ({ req, url }) => {
      return eventStream({
        initial: service.allEventsAfter(cursor(url.searchParams.get("after"))),
        follow: true,
        signal: req.signal,
        subscribe: service.subscribe.bind(service),
      })
    },
  }

  const routes: CompiledRoute[] = (Object.entries(ROUTES) as Array<[RouteName, { method: string; path: string }]>).map(
    ([name, definition]) => ({
      name,
      method: definition.method,
      segments: definition.path.split("/").filter(Boolean),
      handler: handlers[name],
    }),
  )

  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get("origin")
    try {
      // DNS-rebinding defence: reject requests whose Host is not loopback and
      // not explicitly allowed. A malicious page cannot spoof Host from JS.
      const host = req.headers.get("host") ?? ""
      if (host && !hostHeaderAllowed(host, options.allowedHosts)) {
        throw new ApiError(403, "forbidden_host", `host not allowed: ${host}`)
      }

      if (req.method === "OPTIONS") return withCors(noContent(), origin)

      const url = new URL(req.url)
      if (!authorized(req, options.token)) return withCors(errorResponse(unauthorized()), origin)
      options.onRequest?.(req)

      const path = url.pathname.replace(/\/+$/, "") || "/"
      let pathMatched = false
      for (const route of routes) {
        const params = match(path, `/${route.segments.join("/")}`)
        if (!params) continue
        pathMatched = true
        if (route.method !== req.method) continue
        return withCors(await route.handler({ req, url, params }), origin)
      }

      if (pathMatched) {
        throw new ApiError(405, "method_not_allowed", `${req.method} is not allowed for ${path}`)
      }
      throw notFound(`route ${path} not found`)
    } catch (error) {
      return withCors(errorResponse(error), origin)
    }
  }
}
