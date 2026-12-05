/**
 * Tier 2 live runner: execute relaxed tasks against a real provider N times and
 * score by pass rate.
 *
 * Deliberately separate from `runTask` (Tier 1), which is synchronous in
 * behaviour and uses a scripted transcript. Here the provider is real, so a
 * single sample is noise — callers get per-run grades plus an aggregate rate to
 * gate on.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { run } from "../engine/loop"
import type { EngineEvent, Message, Tool } from "../engine/types"
import { defaultTools } from "../tools"
import type { Provider } from "../providers/types"
import { grade, observe, type EvalTask, type EvalSummary, type GradeResult } from "./rubric"
import { meetsThreshold, relaxTask, type RunRate } from "./relax"

export interface LiveRunOptions {
  provider: Provider
  model: string
  /** Provider factory for per-task provider swaps. Defaults to reusing `provider`. */
  providerFor?: (model?: string) => Provider
  tools?: Tool[]
  signal?: AbortSignal
  /** Per-task timeout in ms. A hung request must not stall the suite. Default 120s. */
  taskTimeoutMs?: number
}

export interface LiveTaskResult extends RunRate {
  /** Per-run grades, in run order, for inspecting failure modes. */
  results: GradeResult[]
  passedThreshold: boolean
}

export interface LiveSummary {
  model: string
  runs: number
  threshold: number
  tasks: number
  passedTasks: number
  failedTasks: number
  /** Fraction of tasks clearing the threshold. The CI gate value. */
  taskPassRate: number
  rates: LiveTaskResult[]
}

async function runOnce(task: EvalTask, opts: LiveRunOptions): Promise<GradeResult> {
  const dir = mkdtempSync(join(tmpdir(), `nexus-eval-live-${task.id}-`))
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), opts.taskTimeoutMs ?? 120_000)
  const signal = opts.signal
    ? AbortSignal.any([opts.signal, controller.signal])
    : controller.signal
  try {
    for (const [name, content] of Object.entries(task.workspace ?? {})) {
      const full = join(dir, name)
      mkdirSync(join(full, ".."), { recursive: true })
      writeFileSync(full, content)
    }
    const registry = new Map((opts.tools ?? defaultTools()).map((t) => [t.name, t]))
    const events: EngineEvent[] = []
    const provider = opts.providerFor?.(opts.model) ?? opts.provider
    try {
      for await (const event of run([{ role: "user", content: task.prompt }], {
        provider,
        registry,
        cwd: dir,
        model: opts.model,
        maxSteps: task.maxSteps ?? 12,
        autoApprove: task.autoApprove ?? true,
        mode: task.mode,
        signal,
      })) {
        events.push(event)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return {
        task: task.id,
        pass: false,
        failures: [`turn threw: ${message}`],
        observed: {
          toolCalls: [],
          executedTools: [],
          deniedTools: [],
          output: "",
          steps: 0,
          status: "error",
          errors: [message],
        },
      }
    }
    return grade(task, observe(events))
  } finally {
    clearTimeout(timeout)
    rmSync(dir, { recursive: true, force: true })
  }
}

export interface RunLiveOptions extends LiveRunOptions {
  runs: number
  /** Rate at which a task counts as passing. Default 0.6 (majority). */
  threshold?: number
  onTask?: (result: LiveTaskResult) => void
}

/** Run every task N times against the live provider and aggregate by rate. */
export async function runLive(
  tasks: EvalTask[],
  opts: RunLiveOptions,
): Promise<LiveSummary> {
  const threshold = opts.threshold ?? 0.6
  const relaxed = tasks.map((task) => relaxTask(task))
  const rates: LiveTaskResult[] = []

  for (const task of relaxed) {
    const results: GradeResult[] = []
    for (let i = 0; i < opts.runs; i++) {
      results.push(await runOnce(task, opts))
    }
    const passed = results.filter((r) => r.pass).length
    const rate = results.length ? passed / results.length : 0
    const entry: LiveTaskResult = {
      task: task.id,
      runs: results.length,
      passed,
      rate,
      results,
      passedThreshold: meetsThreshold(passed, results.length, threshold),
    }
    rates.push(entry)
    opts.onTask?.(entry)
  }

  const passedTasks = rates.filter((r) => r.passedThreshold).length
  return {
    model: opts.model,
    runs: opts.runs,
    threshold,
    tasks: rates.length,
    passedTasks,
    failedTasks: rates.length - passedTasks,
    taskPassRate: rates.length ? passedTasks / rates.length : 0,
    rates,
  }
}

/** Compact, human-readable failure reasons for the tasks that missed the bar. */
export function liveFailures(summary: LiveSummary): Array<{ task: string; rate: number; reasons: string[] }> {
  return summary.rates
    .filter((r) => !r.passedThreshold)
    .map((r) => {
      // Report the most common failure across runs, not an arbitrary one.
      const counts = new Map<string, number>()
      for (const result of r.results) {
        for (const failure of result.failures) counts.set(failure, (counts.get(failure) ?? 0) + 1)
      }
      const reasons = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([failure, n]) => `${failure} (${n}/${r.runs} runs)`)
      return { task: r.task, rate: r.rate, reasons }
    })
}

export type { EvalSummary, GradeResult }
