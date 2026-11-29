import { createRef } from 'react'
import { MantineProvider } from '@mantine/core'
import { render } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import EquationEditor, { type EquationEditorHandle } from './EquationEditor'
import { stubJsdomForApp } from './test/appHarness'

beforeEach(() => stubJsdomForApp({ phone: false }))

it('draws a solved value after its line and drops it on the next edit (F2-3)', () => {
  const ref = createRef<EquationEditorHandle>()
  const { container } = render(
    <MantineProvider env="test">
      <EquationEditor ref={ref} initialDoc={() => 'x = 2\ny = x * 3'} onChange={() => {}} variables={[]} errorLine={null} readouts={new Map([[2, '6']])} />
    </MantineProvider>,
  )
  expect([...container.querySelectorAll('.cm-readout')].map((e) => e.textContent)).toEqual(['= 6'])
  ref.current?.insertStatement('z = y')
  expect(container.querySelector('.cm-readout')).toBeNull()
})
