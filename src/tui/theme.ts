/**
 * Terminal palette — the web rework's palette, mapped onto TUI roles.
 *
 * The TUI never paints a background, so these are text/foreground roles meant
 * for a dark terminal. Values are the site's exact brand hexes where the web
 * has an equivalent role; `tool` and `error` are terminal-only additions (the
 * web has no tool-color or error-red role). Mid-purple #6A2C70 is intentionally
 * absent: it fails contrast as text on every dark surface and is borders/fills
 * only on the web. All roles clear WCAG AA (>= 4.5:1) as text on common dark
 * terminal backgrounds (pure black, GitHub dark, Tyrian, solarized).
 */
export interface Theme {
  /** Primary text — ivory. */
  text: string
  /** Secondary/labels — muted on dark. */
  muted: string
  /** Brand accent: labels, caret, splash, highlights — saffron. */
  accent: string
  /** Tool calls, code, plan-mode marker — light purple (terminal addition). */
  tool: string
  /** Errors and the permission gate — red (terminal addition). */
  error: string
}

const TRUECOLOR: Theme = {
  text: "#F4EDE0", // ivory          — web --surface-light / ink-on-dark
  muted: "#B9A5BD", // muted-on-dark  — web --muted-on-dark
  accent: "#E0A526", // saffron       — web --accent-primary
  tool: "#C9A9D0", // light purple  — terminal addition (purple family, AA on dark)
  error: "#FF6B6B", // red          — terminal addition (AA on all dark backgrounds)
}

/** Brand-adjacent ANSI names for terminals without truecolor. */
const ANSI16: Theme = {
  text: "white",
  muted: "gray",
  accent: "yellow",
  tool: "magenta",
  error: "red",
}

export function theme(
  env: NodeJS.ProcessEnv = process.env,
  stdout: { hasColors?: (count?: number) => boolean } = process.stdout,
): Theme {
  const ct = env.COLORTERM ?? ""
  const truecolor = ct.includes("truecolor") || ct.includes("24bit")
  if (truecolor && stdout.hasColors?.(2 ** 24) !== false) return TRUECOLOR
  return ANSI16
}
