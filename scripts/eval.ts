#!/usr/bin/env bun
/**
 * Deterministic eval runner. No API key, no network.
 *
 *   bun run eval                      # all tasks
 *   bun run eval --task read-single-file
 *   bun run eval --json               # machine-readable report
 *
 * Exit code is 0 only when every task's rubric holds, so CI can gate on it.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { runTasks } from "../src/eval/run"
import { summarizeGrades, type EvalTaskList, type GradeResult } from "../src/eval/rubric"

const root = join(import.meta.dir, "..")
const DEFAULT_TASKS = join(root, "fixtures", "eval", "tasks.json")

function take(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag)
  if (i < 0) return undefined
  return args[i + 1]
}

function flag(args: string[], name: string): boolean {
  return args.includes(name)
}

const args = process.argv.slice(2)
const tasksPath = take(args, "--tasks") ?? DEFAULT_TASKS
const only = take(args, "--task")
const asJson = flag(args, "--json")
const outDir = take(args, "--out")

const list = JSON.parse(readFileSync(tasksPath, "utf8")) as EvalTaskList
const tasks = only ? list.tasks.filter((t) => t.id === only) : list.tasks
if (tasks.length === 0) {
  console.error(`no tasks matched${only ? ` --task ${only}` : ""} in ${tasksPath}`)
  process.exit(2)
}

const started = Date.now()
const { results } = await runTasks(tasks, {
  onResult: (result: GradeResult) => {
    if (asJson) return
    // Stream progress as each task finishes so a hang is visible.
    process.stderr.write(result.pass ? "  ok   " : "  FAIL ")
    process.stderr.write(`${result.task}${result.pass ? "" : ` — ${result.failures[0]}`}\n`)
  },
})
const summary = summarizeGrades(results)

if (outDir) {
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, "eval.json"), JSON.stringify({ summary, results }, null, 2))
}

if (asJson) {
  console.log(JSON.stringify({ summary, results }, null, 2))
} else {
  const elapsed = ((Date.now() - started) / 1000).toFixed(2)
  console.log("")
  console.log(`${summary.passed}/${summary.tasks} passed (${(summary.passRate * 100).toFixed(1)}%) in ${elapsed}s`)
  if (summary.failed > 0) {
    console.log("")
    for (const failure of summary.failures) {
      console.log(`  ${failure.task}`)
      for (const reason of failure.failures) console.log(`    - ${reason}`)
    }
  }
}

process.exit(summary.failed === 0 ? 0 : 1)
