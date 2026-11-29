import { normalizeTables } from './tables'
// Story 10.10: Unified project file (`.frees` JSON).
//
// A single document capturing the entire workspace — equation text, Variable
// Information, parametric/function tables, plots, digitizer state, and all
// diagrams — so a model can be saved to and opened from one file, and
// autosaved/restored across reloads. This supersedes the scattered per-feature
// localStorage keys: on save everything is collected into one object written to
// `frees.project`; the legacy keys remain only as a one-time migration source.

import { DEFAULT_STOP_CRITERIA } from './api'
import { writeToHandle } from './saveTarget'
import type { StopCriteria, UnitSystem } from './api'
import { DEFAULT_DRAFT, type VariableDraft } from './VariableInfoModal'
import type { TableSpec } from './tables'
import type { PlotSpec } from './plots/types'
import type { PinnedSlider } from './sliders'
import { sanitizeBaseline, sanitizeScenarios, type Baseline, type ScenarioState } from './runs'
import { fromV3, sanitizePresentation, type SchematicPresentation } from './schematic/presentation'

// v2 (Data Analyzer Phase 2): + `analyzers` slice — layout, signal
// assignments and measurement file REFS only ("template mode", §2.5b in
// todo.md); bulk samples never enter the project file. v1 files migrate by
// defaulting the slice to []. Since D11 the slice is inert: parsed, carried
// and re-serialized, never rendered (see AnalyzerSpec below).
// v3: + `schematic` slice — where the user has dragged each block on the
// rendered schematic. Earlier files migrate by defaulting it to {}, which is
// exactly "nothing dragged yet".
// v4: `schematic` becomes the presentation (CFG-03): absolute positions, locks,
// user areas and view settings. v3 offsets carry over as `legacyOffsets`, made
// absolute against the layout they were measured from once the network is
// checked (`resolveLegacy`).
// v5: + sheets (VIEW-10/WIRE-11): further sheets of the same model, blocks
// moved off the main sheet, and off-page connector names. A v4 presentation
// has none, so it opens with every block on the main sheet, as it was drawn.
// v6: + COMP-08 symbols: the project's sanitised SVG symbol templates, and a
// block, type or project style's built-in shape, project symbol and port
// anchors. Additive: a v5 file opens with the type's own symbols.
// v7: + RUN-07 scenarios: named sets of input values and the active one.
// Additive: a v6 file opens with no scenarios, solving the document's inputs.
// v8: + the pinned baseline run the Runs view compares against. Additive: a
// v7 file opens with no baseline, as every session used to.
const PROJECT_VERSION = 8
const PROJECT_KEY = 'frees.project'

/**
 * A free-form spreadsheet workbook, as persisted in `.frees` files.
 *
 * The spreadsheet FEATURE is removed (decision D10, Wave H) — no UI renders
 * or edits these any more. The type stays because the data stays: a loaded
 * project's `spreadsheets` array is carried inert through App and written
 * back on save, never destroyed (the `linkedTableId` precedent — D10's
 * compatibility policy). App shows a one-time notice when a loaded project's
 * array is non-empty.
 */
export interface SpreadsheetSpec {
  id: string
  name: string
  /** Sheet data array — opaque JSON. Each entry is `{ name, id, celldata,
   *  styles, … }` in the legacy `{ r, c, v: { v, m, f? } }` cell shape. */
  sheets: unknown[]
  /** Input bindings (variable name → cell ref); inert since D10. */
  bindings?: Record<string, string>
  /** Result bindings (variable name → cell ref); inert since D10. */
  resultBindings?: Record<string, string>
  /** Whether result bindings auto-synced after a solve; inert since D10. */
  autoSync?: boolean
  /** SUPERSEDED even before D10 (the old one-off parametric↔sheet link);
   * kept parsed for downgrade safety. */
  linkedTableId?: string
}

/**
 * One Data Analyzer window, as persisted in `.frees` files.
 *
 * The Data Analyzer FEATURE is removed (decision D11, Wave J) — nothing
 * renders or edits these any more, and the strip/signal shape they described
 * left with `src/analyzer/`. The slice stays because the data stays: a loaded
 * project's `analyzers` array is carried inert through App and written back on
 * save, never destroyed (the D10 `spreadsheets` precedent). App shows a
 * one-time notice when a loaded project's array is non-empty.
 *
 * Only the two fields the notice and the window titles ever needed are typed;
 * the rest of each spec (files, strips, signal colors, offsets) rides along as
 * opaque JSON so a downgrade to a build that still has the Analyzer finds its
 * sessions intact.
 */
export interface AnalyzerSpec {
  id: string
  name: string
  [key: string]: unknown
}

// Child-owned localStorage keys bridged into the project file. These mirror the
// literals used inside DigitizerTab.tsx and WorkspaceDock.tsx; the project
// file is the source of truth, those keys act as local caches.
const DIGITIZER_KEY = 'frees-digitizer'
const DOCK_LAYOUT_KEY = 'frees-dock-layout-v3'

/** The in-memory workspace slices owned by App.tsx that make up a project. */
export interface ProjectSlices {
  text: string
  varDrafts: Record<string, VariableDraft>
  stopCriteria: StopCriteria
  unitSystem: UnitSystem
  fillMissing: boolean
  stateUnitIds: Record<string, string>
  tables: TableSpec[]
  plots: PlotSpec[]
  spreadsheets: SpreadsheetSpec[]
  analyzers: AnalyzerSpec[]
  /** Parameters pinned to the workspace slider strip. */
  sliders?: PinnedSlider[]
  /** RUN-07: named input scenarios and the active one. */
  scenarios?: ScenarioState
  /** The pinned run the Runs view compares against, or null. */
  baseline?: Baseline | null
  /** How the schematic is presented: where the user put blocks, locks,
   *  areas and view settings. The network itself is always derived from the
   *  document. */
  schematic?: SchematicPresentation
}

export interface FreesProject extends ProjectSlices {
  version: number
  savedAt: string
  /** Malformed schematic entries dropped while this was read; never saved. */
  schematicRepaired?: number
  // Bridged from child-owned localStorage; opaque to App.
  digitizer: unknown
  dockLayout: unknown
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Assemble a complete project from App's slices plus the bridged child state. */
export function buildProject(slices: ProjectSlices): FreesProject {
  return {
    version: PROJECT_VERSION,
    savedAt: new Date().toISOString(),
    ...slices,
    digitizer: readJson(DIGITIZER_KEY),
    dockLayout: readJson(DOCK_LAYOUT_KEY),
  }
}

/**
 * Write the child-owned slices back to their localStorage caches so that
 * remounting DigitizerTab / DiagramTab restores them from an opened project.
 */
export function writeBridgedKeys(project: FreesProject) {
  try {
    if (project.digitizer != null) {
      localStorage.setItem(DIGITIZER_KEY, JSON.stringify(project.digitizer))
    } else {
      localStorage.removeItem(DIGITIZER_KEY)
    }
    if (project.dockLayout != null) {
      localStorage.setItem(DOCK_LAYOUT_KEY, JSON.stringify(project.dockLayout))
    } else {
      localStorage.removeItem(DOCK_LAYOUT_KEY)
    }
  } catch {
    // Quota or serialization failures are non-fatal; the in-memory state still loads.
  }
}

const ALLOWED_UNIT_SYSTEMS: readonly UnitSystem[] = ['SI', 'ENG_SI', 'ENGLISH']

/** Deep-copy to plain JSON data, dropping anything non-serializable. */
function plainJson<T>(value: T): T {
  try {
    return JSON.parse(JSON.stringify(value ?? null)) as T
  } catch {
    return null as T
  }
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/**
 * Validate and normalize a project into the plain, schema-shaped payload that is
 * safe to persist. Every field is checked against its expected type — and the
 * unit system against an allowlist — before it can reach browser storage, so a
 * project can never poison localStorage with unvalidated, externally influenced
 * values (tssecurity:S8475). Sanitizing here, at write time, keeps the trust
 * boundary independent of whatever code later reads the value back. Returns
 * null for non-object input.
 */
function sanitizeProject(project: FreesProject): FreesProject | null {
  if (project == null || typeof project !== 'object') return null
  const sc = (project.stopCriteria ?? {}) as Partial<StopCriteria>
  return {
    version: PROJECT_VERSION,
    savedAt: typeof project.savedAt === 'string' ? project.savedAt : new Date().toISOString(),
    text: typeof project.text === 'string' ? project.text : '',
    varDrafts: plainJson(project.varDrafts) ?? {},
    stopCriteria: {
      maxIterations: finiteNumber(sc.maxIterations, DEFAULT_STOP_CRITERIA.maxIterations),
      relativeResiduals: finiteNumber(sc.relativeResiduals, DEFAULT_STOP_CRITERIA.relativeResiduals),
      changeInVariables: finiteNumber(sc.changeInVariables, DEFAULT_STOP_CRITERIA.changeInVariables),
      elapsedTimeSeconds: finiteNumber(sc.elapsedTimeSeconds, DEFAULT_STOP_CRITERIA.elapsedTimeSeconds),
      ...(typeof sc.complexMode === 'boolean' ? { complexMode: sc.complexMode } : {}),
    },
    unitSystem: ALLOWED_UNIT_SYSTEMS.includes(project.unitSystem) ? project.unitSystem : 'SI',
    fillMissing: Boolean(project.fillMissing),
    stateUnitIds: plainJson(project.stateUnitIds) ?? {},
    tables: normalizeTables(plainJson(project.tables)),
    plots: Array.isArray(project.plots) ? plainJson(project.plots) : [],
    spreadsheets: Array.isArray(project.spreadsheets) ? plainJson(project.spreadsheets) : [],
    analyzers: Array.isArray(project.analyzers) ? plainJson(project.analyzers) : [],
    sliders: Array.isArray(project.sliders) ? plainJson(project.sliders) : [],
    // Scenario inputs become engine source lines: validated, not just cloned.
    scenarios: sanitizeScenarios(project.scenarios).state,
    baseline: sanitizeBaseline(project.baseline).baseline,
    schematic: sanitizePresentation(project.schematic).presentation,
    digitizer: plainJson(project.digitizer),
    dockLayout: plainJson(project.dockLayout),
  }
}

/**
 * Normalize a project read back from any browser storage (localStorage,
 * IndexedDB) to the current version and schema. Storage is outside the app's
 * trust boundary regardless of which API it hides behind, so reads go through
 * the same migrate-then-sanitize path as writes.
 */
export function normalizeStoredProject(raw: unknown): FreesProject | null {
  if (raw == null || typeof raw !== 'object') return null
  return sanitizeProject(migrate(raw as FreesProject))
}

export function saveProjectLocal(project: FreesProject) {
  const safe = sanitizeProject(project)
  if (safe == null) return
  try {
    localStorage.setItem(PROJECT_KEY, JSON.stringify(safe))
  } catch {
    // Autosave is best-effort; ignore quota errors.
  }
}

export function loadProjectLocal(): FreesProject | null {
  const raw = readJson(PROJECT_KEY)
  return raw ? migrate(raw as FreesProject) : null
}

export function clearProjectLocal() {
  try {
    localStorage.removeItem(PROJECT_KEY)
  } catch {
    // ignore
  }
}

/** Normalize a parsed project to the current version, filling missing slices. */
function migrate(p: FreesProject): FreesProject {
  // Pre-v3 files predate saved schematic positions (nothing dragged); v3 saved
  // offsets; v4 saves the presentation.
  const schematic = (p.version ?? 0) < 4 ? fromV3(p.schematic) : sanitizePresentation(p.schematic)
  return {
    version: PROJECT_VERSION,
    savedAt: p.savedAt ?? new Date().toISOString(),
    text: p.text ?? '',
    varDrafts: p.varDrafts ?? {},
    stopCriteria: p.stopCriteria,
    unitSystem: p.unitSystem ?? 'SI',
    fillMissing: Boolean(p.fillMissing),
    stateUnitIds: p.stateUnitIds ?? {},
    tables: normalizeTables(p.tables),
    plots: p.plots ?? [],
    spreadsheets: p.spreadsheets ?? [],
    analyzers: p.analyzers ?? [],
    sliders: p.sliders ?? [],
    scenarios: sanitizeScenarios(p.scenarios).state,
    baseline: sanitizeBaseline(p.baseline).baseline,
    schematic: schematic.presentation,
    ...(schematic.repaired > 0 ? { schematicRepaired: schematic.repaired } : {}),
    digitizer: p.digitizer ?? null,
    dockLayout: p.dockLayout ?? null,
  }
}

function sanitizeFilename(name: string): string {
  const base = name.trim().replace(/\.frees$/i, '').replace(/[^\w.-]+/g, '_')
  return `${base || 'untitled'}.frees`
}

function draftIsCustom(draft: VariableDraft): boolean {
  return (
    draft.guess.trim() !== DEFAULT_DRAFT.guess ||
    draft.lower.trim().toLowerCase() !== DEFAULT_DRAFT.lower.toLowerCase() ||
    draft.upper.trim().toLowerCase() !== DEFAULT_DRAFT.upper.toLowerCase() ||
    Boolean(draft.isUnitsUserSet && draft.units.trim()) ||
    draft.uncertainty.trim() !== DEFAULT_DRAFT.uncertainty
  )
}

/** Inputs that live in the project file but not in equation text. */
export function projectOnlyNotes(slices: ProjectSlices & { digitizer?: unknown }): string[] {
  const notes: string[] = []
  const customGuesses = Object.keys(slices.varDrafts ?? {}).filter((name) =>
    draftIsCustom(slices.varDrafts[name] ?? DEFAULT_DRAFT),
  )
  if (customGuesses.length) {
    notes.push(`Variable Information for ${customGuesses.length} variable(s) (not written as GUESS)`)
  }
  if ((slices.tables ?? []).length) {
    notes.push(`${slices.tables.length} GUI table(s) / imported map(s)`)
  }
  if ((slices.plots ?? []).length) {
    notes.push(`${slices.plots.length} plot(s)`)
  }
  if ((slices.sliders ?? []).length) {
    notes.push(`${slices.sliders!.length} slider override(s)`)
  }
  if (slices.scenarios?.list.length) {
    notes.push(`${slices.scenarios.list.length} scenario(s)`)
  }
  const s = slices.schematic
  const styled = s && (Object.keys(s.styles.project).length || Object.keys(s.styles.types).length || Object.keys(s.styles.instances).length)
  if (s && (Object.keys(s.positions).length || Object.keys(s.legacyOffsets).length || s.locked.length || s.areas.length || styled)) {
    notes.push('schematic layout (positions, locks, areas, styles)')
  }
  if ((slices.spreadsheets ?? []).length) {
    notes.push('legacy spreadsheet slice')
  }
  if ((slices.analyzers ?? []).length) {
    notes.push('legacy analyzer slice')
  }
  if (slices.digitizer != null) {
    notes.push('digitizer map data')
  }
  return notes
}

/** Download only the editor document — not the `.frees` project. */
export function downloadEquationText(text: string, filename: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = sanitizeFilename(filename).replace(/\.frees$/i, '.txt')
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Trigger a browser download of the project as a `.frees` JSON file. */
function downloadProject(project: FreesProject, filename: string) {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = sanitizeFilename(filename)
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export interface SaveViaPickerResult {
  /** True if the project was saved (or a download was triggered). */
  saved: boolean
  /**
   * The picked file's handle when the FS Access API produced one (Chromium) —
   * Wave I keeps it so plain Save can write back without a picker. Null on
   * the download fallback and on cancel.
   */
  handle: FileSystemFileHandle | null
}

/** The picker/handle file-type filter — one definition for save and open. */
export const FREES_FILE_TYPES = [
  { description: 'frees project', accept: { 'application/json': ['.frees'] } },
]

/**
 * Save the project, letting the user choose the destination via the File System
 * Access API (showSaveFilePicker) where supported. Falls back to a plain browser
 * download (fixed Downloads folder) on browsers without the API (e.g. Firefox).
 *
 * `saved` is false only when the user cancelled the picker — so callers can
 * keep the dirty flag set.
 */
export async function saveProject(project: FreesProject, filename: string): Promise<SaveViaPickerResult> {
  const json = JSON.stringify(project, null, 2)
  const suggestedName = sanitizeFilename(filename)
  const picker = (window as unknown as {
    showSaveFilePicker?: (opts: unknown) => Promise<FileSystemFileHandle>
  }).showSaveFilePicker

  if (typeof picker === 'function') {
    try {
      const handle = await picker({ suggestedName, types: FREES_FILE_TYPES })
      const writable = await handle.createWritable()
      await writable.write(json)
      await writable.close()
      return { saved: true, handle }
    } catch (err) {
      // The user dismissed the picker — leave the project unsaved (and dirty).
      if (err instanceof DOMException && err.name === 'AbortError') return { saved: false, handle: null }
      // Any other failure (permissions, unsupported) falls back to a download.
    }
  }

  downloadProject(project, filename)
  return { saved: true, handle: null }
}

/**
 * Wave I: re-save to the file the project came from, no picker. Serializes
 * exactly like `saveProject` and defers the permission dance to
 * `writeToHandle`; the caller falls back to the picker on 'denied'/'failed'.
 */
export async function saveProjectToHandle(
  project: FreesProject,
  handle: FileSystemFileHandle,
): Promise<'saved' | 'denied' | 'failed'> {
  return writeToHandle(handle, JSON.stringify(project, null, 2))
}

/** Larger than any project a person writes; past it, the file is not one. */
export const MAX_PROJECT_BYTES = 64 * 1024 * 1024

/** Read and validate an opened `.frees` file. */
export async function readProjectFile(file: File): Promise<FreesProject> {
  if (file.size > MAX_PROJECT_BYTES) {
    throw new Error(`This file is ${(file.size / 1048576).toFixed(0)} MB; a .frees project is at most ${MAX_PROJECT_BYTES / 1048576} MB.`)
  }
  const raw = await file.text()
  const parsed = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || !('version' in parsed)) {
    throw new Error('Not a valid .frees project file.')
  }
  if ((parsed as FreesProject).version > PROJECT_VERSION) {
    throw new Error(
      `This project was saved by a newer version of frees (v${(parsed as FreesProject).version}).`,
    )
  }
  return migrate(parsed as FreesProject)
}
