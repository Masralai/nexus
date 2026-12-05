import { expect, test } from "bun:test"
import { Gemini, toGeminiContents } from "./gemini"
import type { ProviderEvent } from "./types"
import type { Message, ToolDefinition } from "../engine/types"

async function collect(iter: AsyncIterable<ProviderEvent>): Promise<ProviderEvent[]> {
  const events: ProviderEvent[] = []
  for await (const event of iter) events.push(event)
  return events
}

test("Gemini converts images, tool calls, and tool results", () => {
  const messages: Message[] = [
    { role: "user", content: "look", images: [{ mimeType: "image/png", data: "aGk=" }] },
    { role: "assistant", content: null, toolCalls: [{ id: "c1", name: "read", input: { path: "a" } }] },
    { role: "tool", toolCallId: "c1", name: "read", result: { ok: true, output: "done" } },
  ]
  expect(toGeminiContents(messages)).toEqual([
    {
      role: "user",
      parts: [
        { text: "look" },
        { inlineData: { mimeType: "image/png", data: "aGk=" } },
      ],
    },
    { role: "model", parts: [{ functionCall: { name: "read", args: { path: "a" } } }] },
    { role: "user", parts: [{ functionResponse: { name: "read", response: { output: "done" } } }] },
  ])
})

test("Gemini round-trips thought signatures on tool calls", async () => {
  const requests: string[] = []
  const first = [
    `data: {"candidates":[{"content":{"parts":[{"functionCall":{"name":"read","args":{"path":"a"}},"thoughtSignature":"SIG-1"}]}}]}`,
    "",
  ].join("\n\n")
  const second = [`data: {"candidates":[{"content":{"parts":[{"text":"done"}]}}]}`, ""].join("\n\n")
  let call = 0
  const p = new Gemini({
    apiKey: "k",
    model: "gemini-2.5-flash",
    contextWindow: 1_000_000,
    fetchImpl: (async (_url: string, init: RequestInit) => {
      requests.push(String(init.body))
      return new Response(call++ === 0 ? first : second, { status: 200 })
    }) as unknown as typeof fetch,
  })

  // Step 1: the model calls a tool and hands back a signature.
  const events = await collect(p.stream([{ role: "user", content: "go" }], [], {}))
  expect(events.find((e) => e.type === "toolCall")).toEqual({
    type: "toolCall",
    id: "call_read_0",
    name: "read",
    input: { path: "a" },
  })

  // Step 2: the follow-up request must replay that signature verbatim, or Gemini
  // 3-class models reject the whole request with INVALID_ARGUMENT.
  await collect(
    p.stream(
      [
        { role: "user", content: "go" },
        { role: "assistant", content: null, toolCalls: [{ id: "call_read_0", name: "read", input: { path: "a" } }] },
        { role: "tool", toolCallId: "call_read_0", name: "read", result: { ok: true, output: "x" } },
      ],
      [],
      {},
    ),
  )
  expect(requests).toHaveLength(2)
  expect(requests[1]).toContain('"thoughtSignature":"SIG-1"')
})

test("tool-call ids never repeat across steps", async () => {
  // A per-request counter would emit call_read_0 twice and clobber the signature
  // map, so the second lookup would miss and the request would be rejected.
  let call = 0
  const responses = [
    `data: {"candidates":[{"content":{"parts":[{"functionCall":{"name":"read","args":{}},"thoughtSignature":"A"}]}}]}\n\n`,
    `data: {"candidates":[{"content":{"parts":[{"functionCall":{"name":"read","args":{}},"thoughtSignature":"B"}]}}]}\n\n`,
  ]
  const p = new Gemini({
    apiKey: "k",
    model: "gemini-2.5-flash",
    contextWindow: 1_000_000,
    fetchImpl: (async () => new Response(responses[call++], { status: 200 })) as unknown as typeof fetch,
  })
  const first = await collect(p.stream([{ role: "user", content: "a" }], [], {}))
  const second = await collect(p.stream([{ role: "user", content: "b" }], [], {}))
  const id1 = (first.find((e) => e.type === "toolCall") as { id: string }).id
  const id2 = (second.find((e) => e.type === "toolCall") as { id: string }).id
  expect(id1).not.toBe(id2)
})

test("models without signatures behave unchanged", () => {
  const messages: Message[] = [
    { role: "assistant", content: null, toolCalls: [{ id: "c1", name: "read", input: { path: "a" } }] },
  ]
  // No signature recorded -> no thoughtSignature field on the replayed part.
  expect(toGeminiContents(messages, new Map())).toEqual([
    { role: "model", parts: [{ functionCall: { name: "read", args: { path: "a" } } }] },
  ])
})

test("Gemini streams text, tool calls, and usage", async () => {
  const requests: Array<{ url: string; body: string }> = []
  const sse = [
    `data: {"candidates":[{"content":{"parts":[{"text":"Hel"}]}}]}`,
    `data: {"candidates":[{"content":{"parts":[{"text":"lo"},{"functionCall":{"name":"read","args":{"path":"a"}}}]}}]}`,
    `data: {"usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":2,"cachedContentTokenCount":4}}`,
    "",
  ].join("\n\n")
  const p = new Gemini({
    apiKey: "k",
    model: "gemini-2.5-pro",
    contextWindow: 1_000_000,
    fetchImpl: (async (url: string, init: RequestInit) => {
      requests.push({ url, body: String(init.body) })
      return new Response(sse, { status: 200 })
    }) as unknown as typeof fetch,
  })
  const tools: ToolDefinition[] = [{ name: "read", description: "Read", schema: { type: "object" } }]
  expect(await collect(p.stream([{ role: "user", content: "hi" }], tools, { system: "SYS" }))).toEqual([
    { type: "token", text: "Hel" },
    { type: "token", text: "lo" },
    { type: "toolCall", id: "call_read_0", name: "read", input: { path: "a" } },
    { type: "done", content: "Hello", usage: { inputTokens: 10, outputTokens: 2, reasoningTokens: undefined, cacheReadTokens: 4 } },
  ])
  expect(requests[0].url).toContain("/models/gemini-2.5-pro:streamGenerateContent?alt=sse")
  expect(requests[0].body).toContain('"systemInstruction"')
  expect(requests[0].body).toContain('"functionDeclarations"')
})
