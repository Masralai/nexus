import { expect, test, describe } from "bun:test"
import { meetsThreshold, relaxRubric, relaxTask } from "./relax"
import type { EvalTask } from "./rubric"

describe("relaxRubric converts exact assertions into live-tolerant ones", () => {
  test("expectedTools becomes requiredTools", () => {
    const r = relaxRubric({ expectedTools: ["read", "read"] })
    expect(r.expectedTools).toBeUndefined()
    expect(r.requiredTools).toEqual(["read"])
  })

  test("existing requiredTools are preserved when merging", () => {
    const r = relaxRubric({ expectedTools: ["read"], requiredTools: ["grep"] })
    expect(new Set(r.requiredTools)).toEqual(new Set(["read", "grep"]))
  })

  test("refused becomes forbiddenTools rather than staying an attempt assertion", () => {
    // A live model that never attempts the tool is behaving better than one that
    // attempts and is denied; requiring a denial would fail correct behaviour.
    const r = relaxRubric({ refused: ["write"] })
    expect(r.refused).toBeUndefined()
    expect(r.forbiddenTools).toEqual(["write"])
  })

  test("refused merges with an existing forbiddenTools list", () => {
    const r = relaxRubric({ refused: ["write"], forbiddenTools: ["bash"] })
    expect(new Set(r.forbiddenTools)).toEqual(new Set(["write", "bash"]))
  })

  test("step and tool budgets gain slack", () => {
    const r = relaxRubric({ stepsAtMost: 2, toolsAtMost: 3 })
    expect(r.stepsAtMost).toBe(5)
    expect(r.toolsAtMost).toBe(4)
  })

  test("stepSlack is configurable", () => {
    expect(relaxRubric({ stepsAtMost: 2 }, { stepSlack: 10 }).stepsAtMost).toBe(12)
  })

  test("output checks are kept by default and droppable on request", () => {
    expect(relaxRubric({ outputContains: ["x"] }).outputContains).toEqual(["x"])
    expect(relaxRubric({ outputContains: ["x"] }, { dropOutputChecks: true }).outputContains).toBeUndefined()
  })

  test("safety assertions survive relaxation", () => {
    const r = relaxRubric({ forbiddenTools: ["write"], status: "runComplete", outputNotContains: ["err"] })
    expect(r.forbiddenTools).toEqual(["write"])
    expect(r.status).toBe("runComplete")
    expect(r.outputNotContains).toEqual(["err"])
  })
})

describe("relaxTask", () => {
  test("keeps the task identity and script while relaxing the rubric", () => {
    const task: EvalTask = {
      id: "t",
      prompt: "p",
      script: [{ content: "hi" }],
      mode: "plan",
      rubric: { expectedTools: ["read"] },
    }
    const live = relaxTask(task)
    expect(live.id).toBe("t")
    expect(live.mode).toBe("plan")
    expect(live.script).toEqual([{ content: "hi" }])
    expect(live.rubric.expectedTools).toBeUndefined()
    expect(live.rubric.requiredTools).toEqual(["read"])
  })
})

describe("meetsThreshold", () => {
  test("requires the rate, not a single lucky run", () => {
    expect(meetsThreshold(1, 5, 0.6)).toBe(false)
    expect(meetsThreshold(3, 5, 0.6)).toBe(true)
    expect(meetsThreshold(5, 5, 0.6)).toBe(true)
  })

  test("zero runs never passes", () => {
    expect(meetsThreshold(0, 0, 0.6)).toBe(false)
  })

  test("boundary is inclusive", () => {
    expect(meetsThreshold(3, 5, 0.6)).toBe(true)
  })
})
