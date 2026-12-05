/**
 * Eval runner: execute a task against the real Turn loop with a scripted
 * provider, then grade the observed events. No API key, no network.
 *
 * This closes the gap parity had: `parity-tier2` treats "the run finished" as a
 * pass. Here the pass condition is the rubric — tool choice, refusals, output
 * content, and step count — so the suite measures correctness, not liveness.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { run } from "../engine/loop"
import type { EngineEvent, Tool } from "../engine/types"
import { defaultTools } from "../tools"
import type { Provider, ProviderEvent, StreamOptions } from "../providers/types"
import type { Message, ToolDefinition } from "../engine/types"
import { grade, observe, summarizeGrades, type EvalSummary, type EvalTask, type GradeResult } from "./rubric"

/** A provider that replays a fixed script. Deliberately separate from MockProvider
 *  so eval tasks never depend on mock timing or shared-state behaviour. */
class ScriptedProvider implements Provider {
  readonly id = "scripted"
  readonly supportsCaching = false
  readonly contextWindow: number = 128_000
  readonly maxOutputTokens = 8_192
  private readonly script: EvalTask["script"]
  private cursor = 0

  constructor(script: EvalTask["script"]) {
    this.script = script
  }

  async *stream(
    _messages: Message[],
    _tools: ToolDefinition[],
    _opts: StreamOptions,
  ): AsyncIterable<ProviderEvent> {
    const turn = this.script[this.cursor++]
    if (!turn) {
      // Running out of script is a fixture bug, not a model behaviour: surface it
      // so a task can never pass by silently producing no work.
      throw new Error(`scripted provider exhausted after ${this.cursor - 1} turn(s)`)
    }
    if (turn.content) yield { type: "token", text: turn.content }
    for (const call of turn.toolCalls ?? []) yield { type: "toolCall", ...call }
    yield {
      type: "done",
      content: turn.content ?? null,
      ...(turn.usage ? { usage: turn.usage } : {}),
    }
  }
}

export interface RunTaskOptions {
  /** Override the tool registry (defaults to defaultTools). */
  tools?: Tool[]
  /** Abort signal for a global timeout. */
  signal?: AbortSignal
}

/** Run one task end-to-end and return the graded result. */
export async function runTask(task: EvalTask, opts: RunTaskOptions = {}): Promise<GradeResult> {
  const dir = mkdtempSync(join(tmpdir(), `nexus-eval-${task.id}-`))
  try {
    for (const [name, content] of Object.entries(task.workspace ?? {})) {
      const full = join(dir, name)
      mkdirSync(join(full, ".."), { recursive: true })
      writeFileSync(full, content)
    }

    const registry = new Map((opts.tools ?? defaultTools()).map((t) => [t.name, t]))
    const events: EngineEvent[] = []
    const provider = new ScriptedProvider(task.script)
    try {
      for await (const event of run([{ role: "user", content: task.prompt }], {
        provider,
        registry,
        cwd: dir,
        model: "eval",
        maxSteps: task.maxSteps ?? 10,
        autoApprove: task.autoApprove ?? true,
        mode: task.mode,
        signal: opts.signal,
      })) {
        events.push(event)
      }
    } catch (error) {
      // A thrown Turn is a hard failure with a readable reason rather than an
      // empty event list that could accidentally satisfy a lenient rubric.
      const message = error instanceof Error ? error.message : String(error)
      return {
        task: task.id,
        pass: false,
        failures: [`turn threw: ${message}`],
        observed: { toolCalls: [], executedTools: [], deniedTools: [], output: "", steps: 0, status: "error", errors: [message] },
      }
    }

    return grade(task, observe(events))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export interface RunAllOptions extends RunTaskOptions {
  /** Called after each task, for progress output. */
  onResult?: (result: GradeResult) => void
}

/** Run every task in order and summarize. Ordering keeps failures reproducible. */
export async function runTasks(tasks: EvalTask[], opts: RunAllOptions = {}): Promise<{
  results: GradeResult[]
  summary: EvalSummary
}> {
  const results: GradeResult[] = []
  for (const task of tasks) {
    const result = await runTask(task, opts)
    results.push(result)
    opts.onResult?.(result)
  }
  return { results, summary: summarizeGrades(results) }
}
