import { Box, Text } from "ink"
import type { FooterView } from "./present"
import type { Theme } from "./theme"

export function Footer({ footer: f, cols, t }: { footer: FooterView; cols: number; t: Theme }) {
  const pct = f.ctxLimit ? `${(f.ctxPct * 100).toFixed(0)}%` : "0%"
  const skills = f.skills.length ? f.skills.join("+") : ""
  return (
    <Box flexDirection="column">
      <Text color={t.muted}>{"─".repeat(Math.max(8, cols))}</Text>
      <Text>
        <Text color={t.muted}>MODE </Text>
        <Text color={f.mode === "plan" ? t.tool : t.text}>{f.mode}</Text>
        <Text color={t.muted}>  ·  MODEL </Text>
        <Text color={t.text}>{f.model}</Text>
        {skills ? (
          <>
            <Text color={t.muted}>  ·  SKILLS </Text>
            <Text color={t.text}>{skills}</Text>
          </>
        ) : null}
        <Text color={t.muted}>  ·  CTX </Text>
        <Text color={t.text}>
          {f.ctxUsed}/{f.ctxLimit} ({pct})
        </Text>
        {f.steps ? (
          <>
            <Text color={t.muted}>  ·  steps </Text>
            <Text color={t.text}>{f.steps}</Text>
          </>
        ) : null}
        {!f.connected ? <Text color={t.error}>  ·  not connected</Text> : null}
      </Text>
    </Box>
  )
}
