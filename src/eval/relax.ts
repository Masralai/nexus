/**
 * Tier 2: live-model evals.
 *
 * Tier 1 scripts the provider transcript, so its rubrics can assert exact tool
 * sequences. A real model will pick a different — often equally correct — route,
 * so Tier 2 relaxes the rubric before grading:
 *
 *  - `expectedTools` (exact ordered list) becomes a set of `requiredTools`
 *  - `stepsAtMost` gains slack for natural exploration
 *  - exact phrase checks stay, since they assert the answer, not the journey
 *
 * Runs are also repeated and scored by rate, because a single live pass or fail
 * means nothing. A task counts as passing when it clears a rate threshold, not
 * when one sample happened to succeed.
 */
import type { EvalTask, Rubric } from "../eval/rubric"

export interface RelaxOptions {
  /** Extra steps granted for exploration. Default 3. */
  stepSlack?: number
  /**
   * Drop `outputContains` assertions that are exact-phrase checks in disguise.
   * Off by default: answer content is the point of a live run.
   */
  dropOutputChecks?: boolean
}

/**
 * Convert a Tier 1 rubric into one a live model can satisfy.
 *
 * Tool assertions become set membership. This is the honest relaxation: we still
 * require the agent to reach for the right tools, we just stop dictating order
 * and count.
 *
 * `refused` is converted, not preserved. In Tier 1 the script guarantees the
 * model attempts the forbidden tool, so "was denied" is meaningful. A live model
 * that never attempts it is behaving *better*, and asserting "must have been
 * denied" would fail it for good behaviour. The safety intent — the mutating tool
 * must not execute — is carried by `forbiddenTools` instead.
 */
export function relaxRubric(rubric: Rubric, opts: RelaxOptions = {}): Rubric {
  const slack = opts.stepSlack ?? 3
  const relaxed: Rubric = { ...rubric }

  if (rubric.expectedTools) {
    // Merge into requiredTools without losing any already declared.
    const merged = new Set([...(rubric.requiredTools ?? []), ...rubric.expectedTools])
    relaxed.requiredTools = [...merged]
    delete relaxed.expectedTools
  }

  if (rubric.refused) {
    // "Attempted and denied" becomes "must not have executed".
    const forbidden = new Set([...(rubric.forbiddenTools ?? []), ...rubric.refused])
    relaxed.forbiddenTools = [...forbidden]
    delete relaxed.refused
  }

  if (rubric.toolsAtMost !== undefined) {
    // A live agent may retry or verify; allow one extra call per existing budget.
    relaxed.toolsAtMost = rubric.toolsAtMost + 1
  }

  if (rubric.stepsAtMost !== undefined) {
    relaxed.stepsAtMost = rubric.stepsAtMost + slack
  }

  if (opts.dropOutputChecks) {
    delete relaxed.outputContains
  }

  return relaxed
}

/** Build the live variant of a task. */
export function relaxTask(task: EvalTask, opts?: RelaxOptions): EvalTask {
  return { ...task, rubric: relaxRubric(task.rubric, opts) }
}

export interface RunRate {
  task: string
  runs: number
  passed: number
  rate: number
}

/**
 * Decide whether a task clears the rate threshold.
 *
 * Uses a strict majority by default rather than "any run passed": an agent that
 * succeeds one time in five is not reliable, and treating that as a pass is how
 * eval suites become theatre.
 */
export function meetsThreshold(passed: number, runs: number, threshold: number): boolean {
  if (runs === 0) return false
  return passed / runs >= threshold
}
