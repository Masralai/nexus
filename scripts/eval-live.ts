#!/usr/bin/env bun
/**
 * Tier 2 live evals: run relaxed tasks against a real provider N times and gate
 * on task pass rate.
 *
 *   bun run eval:live                     # defaults from ~/.nexus.json
 *   bun run eval:live --model gemini-2.5-flash --runs 3
 *   bun run eval:live --preset gemini --task read-single-file --runs 1
 *
 * Requires a resolvable API key (env var or credentials file). Never runs in PR
 * CI — see `.github/workflows/` for where this belongs.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { loadConfig, resolveApiKey } from "../src/cli/config"
import { runLive, liveFailures } from "../src/eval/live"
import { createProvider } from "../src/providers"
import { getPreset } from "../src/providers/presets"
import type { EvalTaskList } from "../src/eval/rubric"

const root = join(import.meta.dir, "..")

function take(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag)
  return i < 0 ? undefined : args[i + 1]
}

const args = process.argv.slice(2)
const tasksPath = take(args, "--tasks") ?? join(root, "fixtures", "eval", "tasks.json")
const only = take(args, "--task")
const modelArg = take(args, "--model")
const presetArg = take(args, "--preset")
const runsArg = take(args, "--runs")
const thresholdArg = take(args, "--threshold")
const asJson = args.includes("--json")

const cfg = loadConfig({ model: modelArg })
const preset = presetArg ?? cfg.preset
const model = modelArg ?? cfg.model
const runs = runsArg ? Number(runsArg) : 3
const threshold = thresholdArg ? Number(thresholdArg) : 0.6

if (!model) {
  console.error("no model configured: pass --model or set NEXUS_MODEL / ~/.nexus.json")
  process.exit(2)
}

const apiKey = resolveApiKey({ ...cfg, preset })
if (!apiKey) {
  console.error(`no API key for preset "${preset}": export the provider key or run /key in the shell`)
  process.exit(2)
}

// The adapter and endpoint are properties of the preset, not of the loaded
// config: `loadConfig()` fills in the *default* preset's baseUrl, so preferring
// it would send Gemini requests to api.openai.com. An explicit --preset must win
// the whole tuple (adapter + baseUrl).
const presetDef = getPreset(preset)
const provider = presetDef?.adapter ?? cfg.provider
const baseUrl = presetDef ? presetDef.baseUrl : cfg.baseUrl

const makeProvider = (m?: string) =>
  createProvider({ provider, preset, model: m ?? model, apiKey, baseUrl })

const providerFor = makeProvider

const list = JSON.parse(readFileSync(tasksPath, "utf8")) as EvalTaskList
const tasks = only ? list.tasks.filter((t) => t.id === only) : list.tasks
if (tasks.length === 0) {
  console.error(`no tasks matched${only ? ` --task ${only}` : ""} in ${tasksPath}`)
  process.exit(2)
}

if (!asJson) {
  console.log(`preset=${preset} model=${model} runs=${runs} threshold=${threshold}`)
}

const started = Date.now()
const summary = await runLive(tasks, {
  provider: makeProvider(),
  providerFor,
  model,
  runs,
  threshold,
  onTask: (r) => {
    if (asJson) return
    // Show the rate so a flaky task is visible immediately, not just at the end.
    const marker = r.passedThreshold ? "ok  " : "FAIL"
    process.stderr.write(`  ${marker} ${r.task.padEnd(38)} ${r.passed}/${r.runs} (${(r.rate * 100).toFixed(0)}%)\n`)
  },
})

const elapsed = ((Date.now() - started) / 1000).toFixed(1)

if (asJson) {
  console.log(JSON.stringify(summary, null, 2))
} else {
  console.log("")
  console.log(
    `${summary.passedTasks}/${summary.tasks} tasks passed at threshold ${summary.threshold} across ${summary.runs} runs (${elapsed}s)`,
  )
  const failures = liveFailures(summary)
  if (failures.length > 0) {
    console.log("")
    for (const f of failures) {
      console.log(`  ${f.task} — ${(f.rate * 100).toFixed(0)}%`)
      for (const reason of f.reasons) console.log(`    - ${reason}`)
    }
  }
}

process.exit(summary.failedTasks === 0 ? 0 : 1)
