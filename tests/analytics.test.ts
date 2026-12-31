import { expect, it } from 'vitest'
import { milestone } from '../src/utils/analytics'

it('sends only approved training metadata and rejects free text', () => {
  expect(
    milestone('train', {
      action: 'complete',
      engine: 'wasm',
      prompt: 'secret',
    }),
  ).toEqual(['lab-complete', { project: 'train', engine: 'wasm' }])
  expect(milestone('safety', { action: 'error', engine: 'user text' })).toEqual(
    ['lab-error', { project: 'safety' }],
  )
  expect(milestone('test', { action: 'raw prompt' })).toBeNull()
})

import { projectId } from '../src/utils/analytics'

it('only records known vision lessons when the visitor switches projects', () => {
  expect(projectId('vision', 'finger')).toBe('finger')
  expect(projectId('vision', 'raw text')).toBe('banana')
  expect(projectId('wine', 'paper')).toBe('wine')
})
