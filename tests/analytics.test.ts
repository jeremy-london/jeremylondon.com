import { expect, it } from 'vitest'
import { entrySource, milestone, projectId } from '../src/utils/analytics'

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

it('only records known vision lessons when the visitor switches projects', () => {
  expect(projectId('vision', 'finger')).toBe('finger')
  expect(projectId('vision', 'raw text')).toBe('banana')
  expect(projectId('wine', 'paper')).toBe('wine')
})

it('groups traffic without recording arbitrary URLs or search terms', () => {
  const source = (ref: string) => entrySource(ref, 'https://jeremylondon.com')
  expect(source('')).toBe('direct')
  expect(source('https://github.com/a/b?q=private')).toBe('github')
  expect(source('https://jeremylondon.com/blog/secret')).toBe('blog')
  expect(source('https://github.com.example.org/')).toBe('referral')
  expect(source('https://jeremylondon.com/')).toBe('home')
  expect(source('bogus')).toBe('unknown')
})
