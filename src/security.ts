import { isIP } from "node:net"
import { isAbsolute, relative, resolve } from "node:path"

/**
 * Hostnames that must never resolve to a network fetch: loopback aliases and
 * cloud metadata endpoints. Matched case-insensitively.
 */
const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
  "metadata",
  "kubernetes.default.svc",
])

/** Strip the port and IPv6 brackets from a Host header value. */
export function hostnameOf(hostHeader: string): string {
  const host = hostHeader.trim().toLowerCase()
  if (!host) return ""
  if (host.startsWith("[")) {
    const end = host.indexOf("]")
    return end === -1 ? host.slice(1) : host.slice(1, end)
  }
  const colon = host.indexOf(":")
  return colon === -1 ? host : host.slice(0, colon)
}

/** True for loopback names and addresses, which never need a CORS origin. */
export function isLoopbackHostname(hostname: string): boolean {
  const name = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "")
  if (!name) return false
  if (name === "localhost" || name.endsWith(".localhost")) return true
  if (name === "::1" || name === "0:0:0:0:0:0:0:1") return true
  if (name === "::ffff:127.0.0.1") return true
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(name)
}

/**
 * Validate a Host header against an allowlist. Loopback hosts are always
 * accepted; otherwise the bare hostname must appear in `allowed`.
 *
 * This defeats DNS rebinding: a page served from `evil.example` cannot reach
 * the loopback server, because the browser sends `Host: evil.example`.
 */
export function hostHeaderAllowed(hostHeader: string, allowed: readonly string[] = []): boolean {
  const hostname = hostnameOf(hostHeader)
  if (!hostname) return false
  if (isLoopbackHostname(hostname)) return true
  const set = new Set(allowed.map((item) => item.trim().toLowerCase()))
  if (set.has(hostname)) return true
  return set.has(hostHeader.trim().toLowerCase())
}

/** True for RFC1918, loopback, link-local, CGNAT, and other non-public IPv4 ranges. */
function isPrivateIpv4(address: string): boolean {
  const parts = address.split(".").map((part) => Number(part))
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true
  const [a = 0, b = 0] = parts as [number, number, number, number]
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true // link-local incl. 169.254.169.254 metadata
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true // CGNAT
  if (a === 198 && (b === 18 || b === 19)) return true
  return false
}

/** True for loopback, unspecified, unique-local, and link-local IPv6 addresses. */
function isPrivateIpv6(address: string): boolean {
  const name = address.toLowerCase()
  if (name === "::" || name === "::1") return true
  if (name.startsWith("fc") || name.startsWith("fd")) return true // unique local
  if (name.startsWith("fe8") || name.startsWith("fe9") || name.startsWith("fea") || name.startsWith("feb")) return true
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(name)
  if (mapped) return isPrivateIpv4(mapped[1]!)
  return false
}

/** True when an IP literal is not routable on the public internet. */
export function isPrivateIp(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "")
  const kind = isIP(bare)
  if (kind === 4) return isPrivateIpv4(bare)
  if (kind === 6) return isPrivateIpv6(bare)
  return true
}

/**
 * Reject URLs that would reach loopback, private networks, or cloud metadata.
 * Applied to model-invoked fetches (webfetch, remote instruction files) to
 * block SSRF via prompt injection.
 */
export function assertSafeHttpUrl(input: string | URL): URL {
  let url: URL
  try {
    url = input instanceof URL ? input : new URL(String(input))
  } catch {
    throw new Error(`invalid url: ${String(input)}`)
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("only http and https urls are supported")
  }
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "")
  if (!hostname) throw new Error("url is missing a host")
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".internal") || hostname.endsWith(".local")) {
    throw new Error(`refusing to fetch private host: ${hostname}`)
  }
  if (isIP(hostname) && isPrivateIp(hostname)) {
    throw new Error(`refusing to fetch private address: ${hostname}`)
  }
  return url
}

export interface SafeFetchOptions {
  maxRedirects?: number
  fetchImpl?: typeof fetch
}

/**
 * fetch() that validates the initial URL and every redirect hop, so a public
 * URL cannot bounce the client onto a private address.
 */
export async function safeFetch(
  input: string | URL,
  init: RequestInit = {},
  opts: SafeFetchOptions = {},
): Promise<Response> {
  const fetchImpl = opts.fetchImpl ?? ((...args: Parameters<typeof fetch>) => globalThis.fetch(...args))
  const maxRedirects = opts.maxRedirects ?? 3
  let url = assertSafeHttpUrl(input)
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetchImpl(url, { ...init, redirect: "manual" })
    const location = res.headers.get("location")
    if (res.status >= 300 && res.status < 400 && location) {
      if (hop === maxRedirects) throw new Error("too many redirects")
      url = assertSafeHttpUrl(new URL(location, url))
      continue
    }
    return res
  }
  throw new Error("too many redirects")
}

/**
 * True for secret-bearing files (.env, .env.local) that tools must not read.
 * `.env.example` is explicitly allowed. Matches on any path separator.
 */
export function isProtectedSecretPath(value: string): boolean {
  const base = value.split(/[\\/]/).pop() ?? value
  if (base === ".env.example" || base.endsWith(".env.example")) return false
  if (base === ".env") return true
  return /^\.env\./.test(base) || /(^|[\\/])\.env(\.|$|[\\/])/.test(value)
}

/**
 * Resolve `target` against `base`, returning undefined when the result escapes
 * base. Absolute paths are accepted only when they stay inside base.
 */
export function resolveWithinBase(base: string, target: string): string | undefined {
  const root = resolve(base)
  const full = isAbsolute(target) ? resolve(target) : resolve(root, target)
  const rel = relative(root, full)
  if (rel === "") return full
  if (rel === ".." || rel.startsWith(`..${separator()}`) || isAbsolute(rel)) return undefined
  return full
}

function separator(): string {
  return process.platform === "win32" ? "\\" : "/"
}
