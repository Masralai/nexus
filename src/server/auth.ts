import { timingSafeEqual } from "node:crypto"

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function bearer(req: Request): string | undefined {
  const header = req.headers.get("authorization")
  if (!header) return undefined
  const [scheme, ...rest] = header.trim().split(/\s+/)
  if (scheme?.toLowerCase() !== "bearer") return undefined
  const token = rest.join(" ")
  return token || undefined
}

function basic(req: Request): string | undefined {
  const header = req.headers.get("authorization")
  if (!header) return undefined
  const [scheme, encoded] = header.trim().split(/\s+/)
  if (scheme?.toLowerCase() !== "basic" || !encoded) return undefined
  try {
    const decoded = Buffer.from(encoded, "base64").toString("utf8")
    const idx = decoded.indexOf(":")
    return idx >= 0 ? decoded.slice(idx + 1) : undefined
  } catch {
    return undefined
  }
}

/**
 * Token from a bearer/basic header or the private header.
 *
 * Query-string tokens are intentionally NOT accepted: they leak through
 * browser history, proxy logs, and Referer headers. SSE and WebSocket clients
 * send the header (fetch) or use a single-use connect ticket instead.
 */
export function requestToken(req: Request): string | undefined {
  return (
    bearer(req) ??
    basic(req) ??
    req.headers.get("x-nexus-token") ??
    undefined
  )
}

/** Empty server tokens disable auth; generated tokens are non-empty in normal use. */
export function authorized(req: Request, token: string): boolean {
  if (!token) return true
  const supplied = requestToken(req)
  return Boolean(supplied && safeEqual(supplied, token))
}
