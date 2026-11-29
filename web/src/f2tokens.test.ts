// @vitest-environment node
// @ts-expect-error Node built-in module not declared in Vite client tsconfig
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./f2tokens.css', import.meta.url), 'utf8')

// F2-1 gate: every text/background pair the FREES 2 screens use meets WCAG AA
// (4.5:1) in both modes, read from the same file the app loads.

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector + ' {')
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/--f2-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const PAIRS: [string, string][] = [
  ['text', 'bg-app'], ['text', 'bg-surface'], ['text', 'bg-subtle'],
  ['text-secondary', 'bg-app'], ['text-secondary', 'bg-surface'], ['text-secondary', 'bg-subtle'],
  ['text-muted', 'bg-surface'], ['text-muted', 'bg-app'],
  ['accent', 'bg-surface'], ['accent', 'bg-app'], ['accent-on', 'accent'], ['accent', 'accent-subtle'],
  ['ok-text', 'bg-surface'], ['warn-text', 'warn-subtle'], ['warn-text', 'bg-surface'],
  ['error-text', 'error-subtle'], ['error-text', 'bg-surface'],
  ['info-text', 'info-subtle'], ['info-text', 'bg-surface'],
  ['code-unit', 'bg-surface'], ['text', 'diff-added'], ['text', 'diff-removed'],
]

describe('F2 tokens', () => {
  const modes = {
    light: block(":root[data-mantine-color-scheme='light']"),
    dark: { ...block(":root[data-mantine-color-scheme='light']"), ...block(":root[data-mantine-color-scheme='dark']") },
  }
  for (const [mode, t] of Object.entries(modes)) {
    it.each(PAIRS)(`${mode}: %s on %s is at least 4.5:1`, (fg, bg) => {
      expect(t[fg], fg).toBeDefined()
      expect(t[bg], bg).toBeDefined()
      expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5)
    })
  }
  it('danger buttons carry white (light) and dark ink (dark) at 4.5:1', () => {
    expect(contrast('#ffffff', modes.light.danger)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(modes.dark['accent-on'], modes.dark.danger)).toBeGreaterThanOrEqual(4.5)
  })
})
