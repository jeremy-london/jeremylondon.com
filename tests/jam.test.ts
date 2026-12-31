import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { arrange, grooves, quantize, scale } from '../src/utils/jam'

it('keeps all six pads in key and gives each backing a downbeat', () => {
  expect(new Set(scale).size).toBe(6)
  expect(scale[5] - scale[0]).toBe(12)
  for (const groove of grooves) {
    const easy = Array.from({ length: 16 }, (_, i) => arrange(groove, i, 0))
    expect(easy[0].kick).toBe(true)
    expect(easy[0].bass).toBeGreaterThan(0)
    expect(easy.filter((step) => step.snare)).toHaveLength(2)
    const busy = easy.map((_, i) => arrange(groove, i, 8))
    expect(busy.filter((step) => step.hat).length).toBeGreaterThan(
      easy.filter((step) => step.hat).length,
    )
    expect(busy.filter((step) => step.bass !== null).length).toBeGreaterThan(
      easy.filter((step) => step.bass !== null).length,
    )
  }
})
it('snaps notes to the nearest beat division across the loop seam', () => {
  expect(quantize(-0.05, 0.125)).toBe(0)
  expect(quantize(0.22, 0.125)).toBe(2)
  expect(quantize(1.98, 0.125)).toBe(0)
  expect(quantize(2.14, 0.125)).toBe(1)
})
it('heads each chapter with its industry and keeps the exit in the fixed concert header', () => {
  expect(readFileSync('src/pages/about.astro', 'utf8')).toContain(
    '<h3>{chapter.industry}</h3>',
  )
  expect(readFileSync('src/components/concert.astro', 'utf8')).toContain(
    'class="leave"',
  )
})
