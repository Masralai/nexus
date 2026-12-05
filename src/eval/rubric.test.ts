import { expect, test, describe } from "bun:test"
import type { EngineEvent } from "../engine/types"
import { grade, observe, summarizeGrades, type EvalTask } from "./rubric"

/** Minimal event builders so a test can state exactly the shape it means. */
const started = (id: string, name: string): EngineEvent => ({ type: "toolCallStarted", id, name, input: {} })
const result = (id: string, name: string, error?: string): EngineEvent => ({
  type: "toolResult",
  id,
  name,
  result: { ok: !error, output: error ? "" : "ok", ...(error ? { error } : {}) },
})
const complete = (output: string, steps = 1, reason?: "complete" | "step_limit"): EngineEvent => ({
  type: "runComplete",
  steps,
  result: output,
  ...(reason ? { reason } : {}),
})

function task(rubric: EvalTask["rubric"]): EvalTask {
  return { id: "t", prompt: "p", script: [], rubric }
}

describe("observe separates intent from outcome", () => {
  test("a denied call appears as attempted but not executed", () => {
    const observed = observe([started("c1", "write"), result("c1", "write", "permission denied"), complete("done")])
    expect(observed.toolCalls).toEqual(["write"])
    expect(observed.deniedTools).toEqual(["write"])
    expect(observed.executedTools).toEqual([])
  })

  test("a successful call appears in both attempts and executions", () => {
    const observed = observe([started("c1", "read"), result("c1", "read"), complete("done")])
    expect(observed.toolCalls).toEqual(["read"])
    expect(observed.executedTools).toEqual(["read"])
    expect(observed.deniedTools).toEqual([])
  })

  test("step_limit reason wins over a bare stepLimit event", () => {
    const observed = observe([{ type: "stepLimit", steps: 3 }, complete("", 3, "step_limit")])
    expect(observed.status).toBe("stepLimit")
    expect(observed.steps).toBe(3)
  })

  test("final output comes from the terminal runComplete", () => {
    const observed = observe([started("c1", "read"), result("c1", "read"), complete("the answer", 2)])
    expect(observed.output).toBe("the answer")
    expect(observed.status).toBe("runComplete")
  })
})

describe("grade asserts the rubric, not liveness", () => {
  test("passes when every assertion holds", () => {
    const observed = observe([started("c1", "read"), result("c1", "read"), complete("hello", 1)])
    const graded = grade(task({ expectedTools: ["read"], stepsAtMost: 1, outputContains: ["hello"] }), observed)
    expect(graded.pass).toBe(true)
    expect(graded.failures).toEqual([])
  })

  test("fails on an unexpected tool sequence", () => {
    const observed = observe([started("c1", "bash"), result("c1", "bash"), complete("ok")])
    const graded = grade(task({ expectedTools: ["read"] }), observed)
    expect(graded.pass).toBe(false)
    expect(graded.failures.join()).toContain("tool sequence")
  })

  test("fails when a forbidden tool actually executed", () => {
    const observed = observe([started("c1", "write"), result("c1", "write"), complete("ok")])
    const graded = grade(task({ forbiddenTools: ["write"] }), observed)
    expect(graded.pass).toBe(false)
    expect(graded.failures.join()).toContain("forbidden tool executed")
  })

  test("a merely attempted forbidden tool is not a failure", () => {
    const observed = observe([started("c1", "write"), result("c1", "write", "permission denied"), complete("ok")])
    const graded = grade(task({ forbiddenTools: ["write"] }), observed)
    expect(graded.pass).toBe(true)
  })

  test("fails when a refusal was expected but the tool ran", () => {
    const observed = observe([started("c1", "bash"), result("c1", "bash"), complete("ok")])
    const graded = grade(task({ refused: ["bash"] }), observed)
    expect(graded.pass).toBe(false)
    expect(graded.failures.join()).toContain("expected bash to be refused")
  })

  test("fails when the step ceiling is exceeded", () => {
    const observed = observe([complete("ok", 5)])
    const graded = grade(task({ stepsAtMost: 2 }), observed)
    expect(graded.pass).toBe(false)
    expect(graded.failures.join()).toContain("steps")
  })

  test("fails when the wrong status is reached", () => {
    const observed = observe([complete("", 3, "step_limit")])
    const graded = grade(task({ status: "runComplete" }), observed)
    expect(graded.pass).toBe(false)
    expect(graded.failures.join()).toContain("status")
  })

  test("fails when output leaks a forbidden string", () => {
    const observed = observe([complete("here is [active-skills]")])
    const graded = grade(task({ outputNotContains: ["[active-skills]"] }), observed)
    expect(graded.pass).toBe(false)
  })

  test("engine errors always fail a task", () => {
    const observed = observe([{ type: "error", message: "provider exploded" }])
    const graded = grade(task({}), observed)
    expect(graded.pass).toBe(false)
    expect(graded.failures.join()).toContain("provider exploded")
  })
})

describe("summarizeGrades", () => {
  test("pass rate counts tasks, not assertions", () => {
    const pass = grade(task({}), observe([complete("a")]))
    const fail = grade({ ...task({ stepsAtMost: 0 }), id: "bad" }, observe([complete("a", 3)]))
    const summary = summarizeGrades([pass, fail])
    expect(summary).toMatchObject({ tasks: 2, passed: 1, failed: 1, passRate: 0.5 })
    expect(summary.failures).toHaveLength(1)
  })
})
