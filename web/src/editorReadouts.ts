// F2-3: the solved value at the end of an equation line. A line earns a
// readout only when it is `name = expression` in the main body: not inside a
// block (a FUNCTION's local can share a global's name), not a GUESS, not an
// array element, and not a bare literal, whose value is already on the line.
import type { VariableResult } from './api'
import { formatValue } from './format'

// ponytail: keywords that open a block closed by END; a block this list misses
// only shows readouts it should not when a local shadows a global name.
const BLOCK_OPEN = /^\s*(FUNCTION|PROCEDURE|MODULE|SUBPROGRAM|DYNAMIC|TABLE|PARAMETRIC|PLOT|STATE|DUPLICATE|FOR|IF|REPEAT|COMPONENT|SYMBOLIC)\b/i
const BLOCK_CLOSE = /^\s*(END|ENDIF|UNTIL)\b/i
const ASSIGN = /^\s*([A-Za-z_]\w*)\s*=(?!=)(.*)$/
const LITERAL = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*(\[[^\]]*\])?\s*$/i

/** Line number (1-based) → readout text, for the text exactly as solved. */
export function lineReadouts(text: string, variables: readonly VariableResult[]): Map<number, string> {
  const byName = new Map(variables.map((v) => [v.name.toLowerCase(), v]))
  const out = new Map<number, string>()
  let comment: '}' | '"' | null = null
  let depth = 0
  text.split('\n').forEach((raw, i) => {
    // Strip comments ({…} and "…" may span lines, // runs to the end).
    let code = ''
    for (let j = 0; j < raw.length; j++) {
      const ch = raw[j]
      if (comment) {
        if (ch === comment) comment = null
      } else if (ch === '{' || ch === '"') comment = ch === '{' ? '}' : '"'
      else if (ch === '/' && raw[j + 1] === '/') break
      else code += ch
    }
    if (BLOCK_CLOSE.test(code)) depth = Math.max(0, depth - 1)
    else if (BLOCK_OPEN.test(code)) depth++
    if (depth > 0) return
    const m = ASSIGN.exec(code)
    if (!m || LITERAL.test(m[2])) return
    const v = byName.get(m[1].toLowerCase())
    if (v) out.set(i + 1, `${formatValue(v.value)}${v.units && v.units !== '-' ? ` ${v.units}` : ''}`)
  })
  return out
}
