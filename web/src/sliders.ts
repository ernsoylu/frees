// Workspace parameter sliders: pin a variable, drag it, watch the solution
// follow. Pure helpers — the range policy and the override wire format — kept
// out of the component so both are testable and the rules are stated once.

import type { SeriesId } from './preferredValues'

/** A variable pinned to the slider strip. Persisted in the project file. */
export interface PinnedSlider {
  /** Variable name in its display spelling (what the user typed). */
  name: string
  /** Current slider value, in the variable's display units. */
  value: number
  /** Display unit, carried into the override so the solver reads it right. */
  units: string
  /** Range ends; resolved once at pin time so dragging never moves the track. */
  min: number
  max: number
  /** Phase L6: what a wheel notch steps through; absent means `defaultSeries`. */
  series?: SeriesId
}

/**
 * The range a newly pinned variable gets. Declared bounds win when both ends
 * are finite and actually bracket the value — that is the user's own
 * statement of the physical range. Otherwise ±50 % of the current value, and
 * for a value of exactly zero (where a percentage collapses to nothing) a
 * unit interval, so the handle can still move.
 */
export function sliderRange(
  value: number,
  lower?: number | null,
  upper?: number | null,
): { min: number; max: number } {
  const lo = typeof lower === 'number' && Number.isFinite(lower) ? lower : null
  const hi = typeof upper === 'number' && Number.isFinite(upper) ? upper : null
  if (lo !== null && hi !== null && hi > lo && value >= lo && value <= hi) {
    return { min: lo, max: hi }
  }
  if (!Number.isFinite(value) || value === 0) {
    return { min: -1, max: 1 }
  }
  // Half-width off the magnitude, applied symmetrically: this stays ascending
  // for negative values too (-10 → [-15, -5]), so no sign branch is needed.
  const half = Math.abs(value) * 0.5
  return { min: value - half, max: value + half }
}

/** Slider granularity: 200 steps across the range, rounded to something a
 *  human would type rather than a float artefact. */
export function sliderStep(min: number, max: number): number {
  const span = Math.abs(max - min)
  if (!Number.isFinite(span) || span <= 0) {
    return 1
  }
  const raw = span / 200
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return nice * magnitude
}

/**
 * One pinned slider as a solve override, in the same equation form the REPL
 * uses. The backend collapses overrides by variable name (last wins), so
 * appending these after the REPL's makes a dragged slider take priority over
 * a stale REPL assignment of the same variable.
 */
export function sliderOverrideEquation(pin: PinnedSlider): string {
  // A pin keeps the unit the solve reported, and the engine reports a
  // resistance as `Ω`, a name the registry knows but the lexer cannot read in
  // a bracket; written back as `ohm`, the override parses.
  const units = pin.units.replaceAll('Ω', 'ohm')
  const unit = units && units !== '-' ? ` [${units}]` : ''
  return `${pin.name} = ${pin.value}${unit}`
}

/** Case-insensitive lookup, matching how the solver treats names. */
export function findPin(pins: readonly PinnedSlider[], name: string): PinnedSlider | undefined {
  const lower = name.toLowerCase()
  return pins.find((p) => p.name.toLowerCase() === lower)
}

/**
 * Names the document assigns a literal — `eta = 0.7`, `P = 250 [kPa]` — which
 * are exactly the variables a slider may drive.
 *
 * This restriction is load-bearing, not cosmetic. An override replaces *any*
 * line that assigns the name, so pinning a computed variable (`c = a*b`)
 * would silently delete the equation that defines it and quietly change the
 * model's physics. A variable given a literal is a parameter; anything else
 * is a result, and results are not draggable.
 */
export function pinnableParameters(text: string): Set<string> {
  const names = new Set<string>()
  if (!text) {
    return names
  }
  for (const rawLine of text.split('\n')) {
    // Comments never declare anything; `{...}` free text is stripped the same
    // way the parser strips it.
    const line = rawLine.replace(/\{[^}]*\}/g, '').trim()
    if (line.startsWith('//')) {
      continue
    }
    for (const segment of line.split(';')) {
      const m = /^\s*([A-Za-z_]\w*)\s*=\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*(\[[^\]]*\])?\s*$/.exec(segment)
      if (m) {
        names.add(m[1].toLowerCase())
      }
    }
  }
  return names
}

/**
 * Slider bounds as typed in the Variable Information window. Returns null when
 * the pair is not a usable track — a non-number, or ends that do not ascend —
 * so the caller can refuse the save instead of shipping a dead slider.
 */
export function parseSliderBounds(minText: string, maxText: string): { min: number; max: number } | null {
  const min = Number(minText.trim())
  const max = Number(maxText.trim())
  if (minText.trim() === '' || maxText.trim() === '') return null
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return null
  return { min, max }
}

/** A pin re-ranged to the given track, with its value pulled back inside it. */
export function withSliderBounds(pin: PinnedSlider, min: number, max: number): PinnedSlider {
  return { ...pin, min, max, value: Math.min(max, Math.max(min, pin.value)) }
}

// M1: a lab or shared experiment's timeline moves the pinned sliders.

/** The value a timeline line sets, in the unit it is written in. */
export interface TimelineValue {
  value: number
  units: string
}

/** The newest value each `name = value [unit]` line of a timeline chunk sets, by lower-case name. */
export function timelineValues(lines: readonly string[]): Map<string, TimelineValue> {
  const out = new Map<string, TimelineValue>()
  for (const line of lines) {
    const m = /^\s*([A-Za-z_][\w.]*)\s*=\s*([-+0-9.eE]+)\s*(?:\[([^\]]*)\])?\s*$/.exec(line)
    if (m) out.set(m[1].toLowerCase(), { value: Number(m[2]), units: (m[3] ?? '').trim() })
  }
  return out
}

/** `convert(from, to)`: the affine map, `null` when there is none, `undefined` while it is not known yet. */
export type TimelineConvert = (from: string, to: string) => { scale: number; shift: number } | null | undefined

/**
 * The sliders a timeline chunk moves. Each takes its name's newest value,
 * converted into the slider's own unit; a pair with no conversion leaves the
 * slider where it is. A pair not known yet also leaves it, and is named in
 * `missing` (`from\u0000to`) so the caller can look it up and apply again.
 */
export function followTimeline<S extends { name: string; units: string; value: number }>(
  sliders: readonly S[],
  values: ReadonlyMap<string, TimelineValue>,
  convert: TimelineConvert,
): { sliders: S[]; missing: string[] } {
  const missing = new Set<string>()
  const moved = sliders.map((s) => {
    const hit = values.get(s.name.toLowerCase())
    if (!hit) return s
    if (hit.units === s.units) return { ...s, value: hit.value }
    const k = convert(hit.units, s.units)
    if (k === undefined) missing.add(`${hit.units}\u0000${s.units}`)
    return k ? { ...s, value: hit.value * k.scale + k.shift } : s
  })
  return { sliders: moved, missing: [...missing] }
}
