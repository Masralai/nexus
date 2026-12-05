import type { AgentMode } from "../engine/mode"
import { Box, Text } from "ink"
import { filterSlashCommands } from "./slash"
import type { Theme } from "./theme"

export function Composer({
  mode,
  value,
  cursor,
  busy,
  slashIdx,
  scrollable,
  historyLen,
  t,
}: {
  mode: AgentMode
  value: string
  cursor: number
  busy: boolean
  slashIdx: number
  scrollable?: boolean
  historyLen?: number
  t: Theme
}) {
  const before = value.slice(0, cursor)
  const after = value.slice(cursor)

  if (busy) {
    return (
      <Box flexDirection="column">
        <Text>
          <Text color={t.accent}>{mode} › </Text>
          <Text color={t.muted}>{before}</Text>
          <Text color={t.accent}>█</Text>
          <Text color={t.muted}>{after}</Text>
        </Text>
        <Text color={t.muted}>running a Turn · Enter queue steering · Ctrl+C abort</Text>
      </Box>
    )
  }
  const slashOpen = value.startsWith("/")
  const slashMatches = slashOpen ? filterSlashCommands(value) : []

  return (
    <Box flexDirection="column">
      <Text>
        <Text color={t.accent}>{mode} › </Text>
        <Text color={t.text}>{before}</Text>
        <Text color={t.accent}>█</Text>
        <Text color={t.text}>{after}</Text>
      </Text>
      {slashOpen ? (
        <Box flexDirection="column" marginTop={1}>
          {slashMatches.length === 0 ? (
            <Text color={t.muted}>no matching commands</Text>
          ) : (
            slashMatches.map((c, i) => (
              <Text key={c.id} color={i === slashIdx ? t.accent : t.muted}>
                {i === slashIdx ? "❯ " : "  "}/{c.id}
                <Text color={t.muted}>  {c.hint}</Text>
              </Text>
            ))
          )}
          <Text color={t.muted}>↑↓ select · Enter run · Esc clear</Text>
        </Box>
      ) : null}
      {scrollable ? (
        <Text color={t.muted}>scroll: wheel · Ctrl+U/D</Text>
      ) : null}
      {!slashOpen && !busy && (historyLen ?? 0) > 0 ? (
        <Text color={t.muted}>↑↓ history</Text>
      ) : null}
    </Box>
  )
}
