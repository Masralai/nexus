/** Default cap for a briefed error line. */
const DEFAULT_MAX = 160

function textOf(input: unknown): string {
  if (input == null) return ""
  if (input instanceof Error) return input.message
  if (typeof input === "string") return input
  if (input && typeof input === "object") {
    const message = (input as { message?: unknown }).message
    if (typeof message === "string") return message
  }
  try {
    return JSON.stringify(input) ?? String(input)
  } catch {
    return String(input)
  }
}

function unescapeJsonString(value: string): string {
  return value.replace(/\\"/g, '"').replace(/\\n/g, " ").replace(/\\\\/g, "\\")
}

function messageFrom(value: unknown): string | undefined {
  if (typeof value === "string") return value
  if (!value || typeof value !== "object") return undefined
  const record = value as Record<string, unknown>
  for (const key of ["message", "detail", "error_msg", "reason"]) {
    if (typeof record[key] === "string") return record[key] as string
  }
  const nested = record.error
  if (typeof nested === "string") return nested
  if (nested && typeof nested === "object") {
    const message = (nested as Record<string, unknown>).message
    if (typeof message === "string") return message
  }
  return undefined
}

/** Pull the human-readable detail out of an HTTP error body (JSON or plain). */
function bodyDetail(body: string): string {
  const trimmed = body.trim()
  if (!trimmed) return ""
  try {
    const message = messageFrom(JSON.parse(trimmed))
    if (message) return message
  } catch {
    /* body is plain text or truncated JSON */
  }
  const quoted = /"(?:message|detail|error_msg)"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(trimmed)
  if (quoted?.[1]) return unescapeJsonString(quoted[1])
  return trimmed
}

/**
 * Collapse an error into a single short line for terminal display.
 * Unwraps provider `HTTP <status>: <json body>` messages to their inner
 * detail so the UI never prints a raw payload block.
 */
export function briefError(input: unknown, max = DEFAULT_MAX): string {
  const raw = textOf(input).replace(/\s+/g, " ").trim()
  if (!raw) return "unknown error"

  let text = raw
  const http = /^(.*?):\s*HTTP\s+(\d{3})(?::\s*(.*))?$/i.exec(raw)
  if (http) {
    const [, label = "", status = "", body = ""] = http
    const detail = bodyDetail(body)
    text = detail ? `${label}: HTTP ${status} — ${detail}` : `${label}: HTTP ${status}`
  }

  const line = text.replace(/\s+/g, " ").trim()
  return line.length <= max ? line : `${line.slice(0, max - 1).trimEnd()}…`
}
