import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { examples, fitRouter } from '../src/utils/agent-router'
import { encoder } from '../src/utils/blink'

const read = (path: string) => readFileSync(`public/ml/blink/${path}`)
const embed = encoder(read('vocab.txt').toString(), read('model.safetensors'))
const train = () =>
  fitRouter(
    examples.map((lines) => lines.join('\n')),
    embed,
  )
it('routes unseen requests with the actual frozen encoder', () => {
  const model = train()
  expect(model.validation.every((v) => v.expected === v.prediction)).toBe(true)
  expect(model.decide('tune my guitar in drop D').result).toContain('D2')
  expect(model.decide('cherry and strawberry wine').result).toContain('Pinot')
  expect(
    model.decide('shutter speed for a camera at 500 px/s').result,
  ).toContain('1/500')
  expect(model.decide('weather tomorrow').choice).toBe(null)
})
it('refuses duplicate lines and empty queries', () => {
  expect(() =>
    fitRouter(
      examples.map(() => 'foo\nbar\nbaz'),
      embed,
    ),
  ).toThrow()
  expect(() => train().decide(' ')).toThrow()
})
