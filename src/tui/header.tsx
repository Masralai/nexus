import { Box, Text } from "ink"
import type { HeaderView } from "./present"
import type { Theme } from "./theme"

export function Header({ header: h, cols, t }: { header: HeaderView; cols: number; t: Theme }) {
  const pct = h.ctxLimit ? `${(h.ctxPct * 100).toFixed(0)}%` : "0%"
  const skills = h.skills.length ? h.skills.join("+") : ""
  return (
    <Box flexDirection="column">
      <Text>
        <Text color={t.muted}>MODE </Text>
        <Text color={h.mode === "plan" ? t.tool : t.text}>{h.mode}</Text>
        <Text color={t.muted}>  ·  MODEL </Text>
        <Text color={t.text}>{h.model}</Text>
        {skills ? (
          <>
            <Text color={t.muted}>  ·  SKILLS </Text>
            <Text color={t.text}>{skills}</Text>
          </>
        ) : null}
        <Text color={t.muted}>  ·  CTX </Text>
        <Text color={t.text}>
          {h.ctxUsed}/{h.ctxLimit} ({pct})
        </Text>
        {h.steps ? (
          <>
            <Text color={t.muted}>  ·  steps </Text>
            <Text color={t.text}>{h.steps}</Text>
          </>
        ) : null}
        {!h.connected ? <Text color={t.error}>  ·  not connected</Text> : null}
      </Text>
      <Text color={t.muted}>{"─".repeat(Math.max(8, cols))}</Text>
    </Box>
  )
}
