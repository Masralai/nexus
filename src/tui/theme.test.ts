import { expect, test } from "bun:test"
import { theme } from "./theme"

test("truecolor terminals get the brand palette", () => {
  const t = theme({ COLORTERM: "truecolor" }, { hasColors: () => true })
  expect(t).toEqual({
    text: "#F4EDE0",
    muted: "#B9A5BD",
    accent: "#E0A526",
    tool: "#C9A9D0",
    error: "#FF6B6B",
  })
})

test("24bit COLORTERM also selects truecolor", () => {
  expect(theme({ COLORTERM: "24bit" }, { hasColors: () => true }).accent).toBe("#E0A526")
})

test("terminals without truecolor fall back to brand-adjacent ANSI names", () => {
  const t = theme({ COLORTERM: "" }, { hasColors: () => false })
  expect(t).toEqual({
    text: "white",
    muted: "gray",
    accent: "yellow",
    tool: "magenta",
    error: "red",
  })
})

test("no blue/cyan media leaks into the palette", () => {
  const truecolor = theme({ COLORTERM: "truecolor" }, { hasColors: () => true })
  const ansi = theme({}, { hasColors: () => false })
  for (const value of [...Object.values(truecolor), ...Object.values(ansi)]) {
    expect(value.toLowerCase()).not.toMatch(/^#(58a6ff|a5d6ff)$/)
    expect(value).not.toBe("cyan")
    expect(value).not.toBe("blue")
  }
})
