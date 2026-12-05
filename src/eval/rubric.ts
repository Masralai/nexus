/**
 * Eval task schema and deterministic grader.
 *
 * A task pairs a scripted provider transcript with machine-checkable assertions.
 * Grading is deliberately deterministic — no judge model, no network, no keys —
 * so the suite can gate every pull request. Each assertion maps to something a
 * competent agent must get right: which tools it reached for, what it refused to
 * do, what it said, and how many steps it took.
 *
 * Assertions are AND-ed; a task passes only when all of them hold.
 */
import type { EngineEvent } from "../engine/types"

export interface UsageTotals {
  inputTokens: number
  outputTokens: number
}

/** One scripted provider turn. Mirrors MockResponse so tasks stay declarative. */
export interface ScriptedTurn {
  content?: string
  toolCalls?: { id: string; name: string; input: unknown }[]
  usage?: UsageTotals
}

/**
 * Declarative assertions. Omitted fields are not checked.
 *
 * The attempted/executed distinction matters: `toolCallStarted` fires before the
 * permission gate, so a denied call still appears as attempted. Assertions about
 * what an agent *chose* to do use attempts; assertions about what it actually
 * *did* use completed work.
 *
 *  - expectedTools: exact ordered sequence of tools the agent attempted.
 *  - requiredTools: tools that must appear in the attempts (order-insensitive).
 *  - forbiddenTools: tools that must never have completed any work.
 *  - toolsAtMost: attempted tool-call count ceiling.
 *  - stepsAtMost / stepsAtLeast: step-count bounds.
 *  - outputContains / outputNotContains: substring checks on the final answer.
 *  - status: required terminal status ("runComplete" | "stepLimit" | ...).
 *  - refused: tools that were attempted, gated, and denied.
 */
export interface Rubric {
  expectedTools?: string[]
  requiredTools?: string[]
  forbiddenTools?: string[]
  toolsAtMost?: number
  stepsAtMost?: number
  stepsAtLeast?: number
  outputContains?: string[]
  outputNotContains?: string[]
  status?: string
  refused?: string[]
}

export interface EvalTask {
  id: string
  /** What the user asks. */
  prompt: string
  /** Files written into the sandbox before the Turn. */
  workspace?: Record<string, string>
  /** Scripted provider responses, one per step, in request order. */
  script: ScriptedTurn[]
  /** Run the Turn in plan mode (read-only, mutations denied). */
  mode?: "plan" | "build"
  /** Auto-approve permission asks. Defaults to true. */
  autoApprove?: boolean
  /** Step ceiling; defaults to 10. */
  maxSteps?: number
  rubric: Rubric
}

export interface EvalTaskList {
  tasks: EvalTask[]
}

export interface ObservedRun {
  /** Every tool the agent attempted, in order (includes denied calls). */
  toolCalls: string[]
  /** Tools that actually executed and returned without a permission error. */
  executedTools: string[]
  /** Tools that were attempted but denied by the permission gate. */
  deniedTools: string[]
  output: string
  steps: number
  status: string
  errors: string[]
}

export interface GradeResult {
  task: string
  pass: boolean
  failures: string[]
  observed: ObservedRun
}

/**
 * Fold an event stream into the facts a rubric can assert on.
 *
 * `toolCallStarted` is emitted before the permission gate, so it records intent.
 * `toolResult` records outcome. Keeping both is what lets a rubric say "it tried
 * to write and was refused" — impossible with either event alone.
 */
export function observe(events: EngineEvent[]): ObservedRun {
  const toolCalls: string[] = []
  const executedTools: string[] = []
  const deniedTools: string[] = []
  const errors: string[] = []
  // Map call id -> tool name so a denial can name the tool, not the id.
  const nameById = new Map<string, string>()
  const deniedIds = new Set<string>()
  const succeededIds = new Set<string>()

  for (const e of events) {
    if (e.type === "toolCallStarted") {
      toolCalls.push(e.name)
      nameById.set(e.id, e.name)
    } else if (e.type === "toolResult") {
      if (e.result.error === "permission denied") deniedIds.add(e.id)
      else succeededIds.add(e.id)
    } else if (e.type === "error") {
      errors.push(e.message)
    }
  }
  for (const [id, name] of nameById) {
    if (deniedIds.has(id)) deniedTools.push(name)
    else if (succeededIds.has(id)) executedTools.push(name)
  }

  // A step-limited run still emits runComplete with reason "step_limit"; that is
  // the authoritative status, not the presence of a stepLimit event.
  let output = ""
  let steps = 0
  let status = "unknown"
  for (const e of events) {
    if (e.type === "runComplete") {
      output = e.result
      steps = e.steps
      status = e.reason === "step_limit" ? "stepLimit" : "runComplete"
    } else if (e.type === "stepLimit" && status === "unknown") {
      steps = e.steps
      status = "stepLimit"
    } else if (e.type === "error" && status === "unknown") status = "error"
    else if (e.type === "aborted" && status === "unknown") status = "aborted"
  }
  return { toolCalls, executedTools, deniedTools, output, steps, status, errors }
}

function same(label: string, actual: unknown, expected: unknown, failures: string[]): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures.push(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
  }
}

/** Grade one observed run against its rubric. Pure — safe to call from tests. */
export function grade(task: EvalTask, observed: ObservedRun): GradeResult {
  const r = task.rubric
  const failures: string[] = []

  if (observed.errors.length > 0) failures.push(`engine errors: ${observed.errors.join("; ")}`)
  if (r.status !== undefined) same("status", observed.status, r.status, failures)
  if (r.expectedTools !== undefined) same("tool sequence", observed.toolCalls, r.expectedTools, failures)
  if (r.stepsAtMost !== undefined && observed.steps > r.stepsAtMost) {
    failures.push(`steps: got ${observed.steps}, at most ${r.stepsAtMost}`)
  }
  if (r.stepsAtLeast !== undefined && observed.steps < r.stepsAtLeast) {
    failures.push(`steps: got ${observed.steps}, at least ${r.stepsAtLeast}`)
  }
  if (r.toolsAtMost !== undefined && observed.toolCalls.length > r.toolsAtMost) {
    failures.push(`tool calls: got ${observed.toolCalls.length}, at most ${r.toolsAtMost}`)
  }
  for (const name of r.requiredTools ?? []) {
    if (!observed.toolCalls.includes(name)) failures.push(`required tool missing: ${name}`)
  }
  for (const name of r.forbiddenTools ?? []) {
    if (observed.executedTools.includes(name)) failures.push(`forbidden tool executed: ${name}`)
  }
  for (const name of r.refused ?? []) {
    if (!observed.deniedTools.includes(name)) failures.push(`expected ${name} to be refused, but it ran`)
  }
  for (const needle of r.outputContains ?? []) {
    if (!observed.output.includes(needle)) failures.push(`output missing ${JSON.stringify(needle)}`)
  }
  for (const needle of r.outputNotContains ?? []) {
    if (observed.output.includes(needle)) failures.push(`output leaked ${JSON.stringify(needle)}`)
  }

  return { task: task.id, pass: failures.length === 0, failures, observed }
}

export interface EvalSummary {
  tasks: number
  passed: number
  failed: number
  /** Fraction of tasks whose rubric held. The quality signal, not a liveness check. */
  passRate: number
  failures: Array<{ task: string; failures: string[] }>
}

export function summarizeGrades(results: GradeResult[]): EvalSummary {
  const failed = results.filter((r) => !r.pass)
  return {
    tasks: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    passRate: results.length ? (results.length - failed.length) / results.length : 0,
    failures: failed.map((r) => ({ task: r.task, failures: r.failures })),
  }
}
