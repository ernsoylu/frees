import { describe, expect, it } from 'vitest'
import { lineReadouts } from './editorReadouts'

const vars = [
  { name: 'A_pipe', value: 0.0019634954, units: 'm^2' },
  { name: 'P_in', value: 350000, units: 'Pa' },
  { name: 'x', value: 4.6940124, units: '-' },
  { name: 'y', value: 2, units: '' },
]

describe('lineReadouts (F2-3)', () => {
  it('reads out a computed line, case-insensitively, and skips a literal input', () => {
    const r = lineReadouts('P_in = 350 [kPa]\na_PIPE = pi# * 0.05^2 / 4\n', vars)
    expect([...r]).toEqual([[2, '0.0019634954 m^2']])
  })

  it('leaves out comments, GUESS, array elements, equalities and unknown names', () => {
    const text = [
      '{ x = y * 2', 'still a comment }', '"x = 3" A_pipe = 1+1', '// A_pipe = 2*y',
      'GUESS x = 2', 'z[1] = x + 1', 'x == y', 'q = x + 1',
      'x = y + 2.6940124 // trailing note',
    ].join('\n')
    expect([...lineReadouts(text, vars)]).toEqual([[3, '0.0019634954 m^2'], [9, '4.6940124']])
  })

  it('shows nothing inside a block, where a local can shadow a global', () => {
    const text = ['FUNCTION f(y)', '  x = y + 1', '  f = x', 'END', 'x = f(y)'].join('\n')
    expect([...lineReadouts(text, vars)]).toEqual([[5, '4.6940124']])
  })
})
