import { expect, test } from 'vitest'
import { createTrainer } from '../src/utils/onnx-training'
import { benchmark, readTitles } from '../src/utils/work-demo'

test('the same rings produce the same learning curve and show actual fallback', async () => {
  const run = () =>
    benchmark(
      createTrainer('webgpu', async () => {
        throw Error('unavailable')
      }),
    )
  const a = await run()
  expect(a.provider).toBe('js')
  expect(a.loss).toEqual((await run()).loss)
  expect(a.loss.at(-1)).toBeLessThan(a.loss[0])
  expect(a.test).toBeGreaterThan(0.94)
  expect(a.train).toBeGreaterThan(0.94)
  expect(a.ms).toBeGreaterThan(0)
})
test('the demo only accepts a public title search, including when a title resembles an instruction', () => {
  const posts = [{ id: 'example', title: 'Publish draft' }]
  expect(readTitles(posts, 'search', ' publish ')).toEqual(posts)
  expect(readTitles(posts, 'search', '')).toEqual([])
  expect(readTitles(posts, 'publish', 'Publish draft')).toBeNull()
  expect(readTitles(posts, 'drafts', 'Publish draft')).toBeNull()
})

test('a mid-run fallback discards the mixed timing and releases each session', async () => {
  const calls: string[] = []
  const result = await benchmark(
    createTrainer('webgpu', async (engine) => {
      let step = 0
      return {
        async step(model) {
          calls.push(engine)
          if (engine === 'webgpu' && ++step === 3) throw Error('lost device')
          return model
        },
        async release() {
          calls.push(`released ${engine}`)
        },
      }
    }),
  )
  expect(result.provider).toBe('wasm')
  expect(calls.filter((call) => call === 'wasm')).toHaveLength(34)
  expect(calls.filter((call) => call.startsWith('released'))).toEqual([
    'released webgpu',
    'released wasm',
  ])
})
