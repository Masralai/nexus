import { Box, Text } from "ink"
import { useEffect, useState } from "react"
import type { EngineEvent } from "../engine/types"
import { briefError } from "../errors"
import { Picker } from "./picker"
import { initialTUIState, reduceEvent, type PermissionRequest, type TUIState } from "./state"
import { assistantStyledRows } from "./markdown"
import { theme } from "./theme"

export type TurnRunner = (
  emit: (ev: EngineEvent) => void,
  ask: (req: PermissionRequest) => Promise<boolean>,
) => Promise<void>

export interface LiveTurnViewProps {
  model: string
  /** Optional task headline (one-shot TUI). */
  task?: string
  run: TurnRunner
  onDone?: (code: number) => void
  onCtrlC?: () => void
  /** When true, render status footer (default true). */
  showStatus?: boolean
  /** External abort wiring — parent handles ctrl+c if provided via onCtrlC. */
  permissionTitle?: (req: PermissionRequest) => string
}

/**
 * Live turn view: reduce engine events + permission ask.
 * Shared by one-shot App and persistent Shell.
 */
export function LiveTurnView({
  model,
  task,
  run,
  onDone,
  showStatus = true,
  permissionTitle = (req) => `Allow ${req.name}? ${req.reason}`,
}: LiveTurnViewProps) {
  const [state, setState] = useState<TUIState>(() => initialTUIState(model))
  const [resolver, setResolver] = useState<((v: boolean) => void) | null>(null)

  useEffect(() => {
    let cancelled = false
    const emit = (ev: EngineEvent): void => {
      if (!cancelled) setState((s) => reduceEvent(s, ev))
    }
    const ask = (req: PermissionRequest): Promise<boolean> =>
      new Promise((resolve) => {
        setState((s) => ({ ...s, permission: req }))
        setResolver(() => resolve)
      })
    void (async () => {
      await run(emit, ask)
    })().catch((e) => {
      if (!cancelled) setState((s) => ({ ...s, done: true, error: String(e) }))
    })
    return () => {
      cancelled = true
    }
  }, [run])

  useEffect(() => {
    if (state.done) onDone?.(state.stepLimit ? 3 : state.aborted ? 2 : state.error ? 1 : 0)
  }, [state.done, state.aborted, state.stepLimit, state.error, onDone])

  const pct = state.status.limit ? `${(state.status.pct * 100).toFixed(0)}%` : "0%"
  const t = theme()

  return (
    <Box flexDirection="column">
      {task ? <Text bold>task: {task}</Text> : null}
      {state.lines.map((l, i) => (
        <Text key={i}>{l}</Text>
      ))}
      {state.assistantOutput ? (
        <Box flexDirection="column">
          {assistantStyledRows(state.assistantOutput, 80).map((row, i) => (
            <Text key={i} color={t.text}>
              {row.segments.map((seg, j) => {
                if (seg.kind === "bold") return <Text key={j} bold>{seg.text}</Text>
                if (seg.kind === "code") return <Text key={j} color={t.tool}>{seg.text}</Text>
                if (seg.kind === "italic") return <Text key={j} dimColor>{seg.text}</Text>
                if (seg.kind === "linkUrl") return <Text key={j} color={t.muted}>{seg.text}</Text>
                if (row.isRule) return <Text key={j} color={t.muted}>{seg.text}</Text>
                if (row.isQuote) return <Text key={j} color={t.muted}>{seg.text}</Text>
                if (row.isHeading) return <Text key={j} bold>{seg.text}</Text>
                return <Text key={j}>{seg.text}</Text>
              })}
            </Text>
          ))}
        </Box>
      ) : null}
      {state.permission && resolver ? (
        <Picker
          title={permissionTitle(state.permission)}
          items={[
            { id: "yes", label: "Approve" },
            { id: "no", label: "Deny" },
          ]}
          onSelect={(id) => {
            resolver(id === "yes")
            setResolver(null)
            setState((s) => ({ ...s, permission: null }))
          }}
          onCancel={() => {
            resolver(false)
            setResolver(null)
            setState((s) => ({ ...s, permission: null }))
          }}
        />
      ) : null}
      {showStatus ? (
        <Box marginTop={1}>
          <Text dimColor>
            ctx {state.status.used}/{state.status.limit} ({pct}) · steps {state.status.steps} · {model}
          </Text>
        </Box>
      ) : null}
      {state.error ? <Text color="red">error: {briefError(state.error)}</Text> : null}
      {state.aborted ? <Text color="red">aborted</Text> : null}
    </Box>
  )
}
