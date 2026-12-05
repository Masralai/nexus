import { expect, test } from "bun:test"
import { briefError } from "./errors"

test("passes plain messages through unchanged", () => {
  expect(briefError("boom")).toBe("boom")
  expect(briefError(new Error("boom"))).toBe("boom")
})

test("unwraps HTTP status and JSON message to a single line", () => {
  const raw = 'openai: HTTP 500: {"error":{"message":"upstream exploded","type":"server_error"}}'
  expect(briefError(raw)).toBe("openai: HTTP 500 — upstream exploded")
})

test("recovers message from truncated JSON bodies", () => {
  const raw = 'anthropic: HTTP 429: {"error":{"message":"rate limited, retry later","type":"rate'
  expect(briefError(raw)).toBe("anthropic: HTTP 429 — rate limited, retry later")
})

test("keeps plain-text HTTP bodies and collapses whitespace", () => {
  expect(briefError("provider: HTTP 502: bad\n  gateway")).toBe("provider: HTTP 502 — bad gateway")
})

test("caps long messages with an ellipsis", () => {
  const out = briefError("x".repeat(400), 40)
  expect(out.length).toBe(40)
  expect(out.endsWith("…")).toBe(true)
})

test("handles non-error values and empties", () => {
  expect(briefError(undefined)).toBe("unknown error")
  expect(briefError({ message: "obj message" })).toBe("obj message")
})
