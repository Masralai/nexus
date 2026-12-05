import { expect, test } from "bun:test"
import { getPreset } from "./presets"
import { getModelInfo } from "./catalog"

test("gemini preset only advertises models a fresh key can call", () => {
  const preset = getPreset("gemini")!
  // Google returns 404 for these on new accounts; keeping them as suggestions
  // broke /key for every new user because verification used suggestedModels[0].
  expect(preset.suggestedModels).not.toContain("gemini-2.5-pro")
  expect(preset.suggestedModels).not.toContain("gemini-2.0-flash")
  expect(preset.suggestedModels.length).toBeGreaterThan(0)
})

test("every suggested gemini model resolves in the catalog", () => {
  const preset = getPreset("gemini")!
  for (const model of preset.suggestedModels) {
    // A fallback entry means the catalog has no data for a model the UI offers.
    expect(getModelInfo(model).id).not.toBe("unknown")
  }
})

test("suggested gemini models have tool support", () => {
  const preset = getPreset("gemini")!
  for (const model of preset.suggestedModels) {
    expect(getModelInfo(model).tools).toBe(true)
  }
})
