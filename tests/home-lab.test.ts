import { expect, it } from 'vitest'
import { homeLabs } from '../src/utils/home-lab'

function run(id: string, query?: string, value?: number, data?: string) {
  const lab = homeLabs.find((lab) => lab.id === id)
  if (!lab) throw Error(id)
  return lab.run(data ?? lab.data, query ?? lab.query, value ?? lab.value)
}

it('handles defaults, endpoints and bad inputs for six simulated homes', () => {
  expect(homeLabs).toHaveLength(6)
  for (const lab of homeLabs) {
    for (const value of [lab.min, lab.value, lab.max]) {
      const { items, trace } = run(lab.id, undefined, value)
      expect(items.length).toBeGreaterThan(0)
      expect(items.every((i) => i.score >= 0 && i.score <= 1)).toBe(true)
      expect(trace.length).toBeGreaterThan(1)
    }
    expect(() => run(lab.id, '')).toThrow()
    expect(() => run(lab.id, undefined, undefined, '')).toThrow()
  }
})

it('combines sensor evidence and raises the decision threshold', () => {
  expect(run('presence', '0 1 1', 95).headline).toContain('Empty')
  expect(run('presence', '1 1 1').headline).toContain('Occupied')
  expect(run('presence', '0 0 0').headline).toContain('Empty')
  expect(() => run('presence', '0 2 1')).toThrow()
})
it('fits a dimmer line from custom readings and bounds its output', () => {
  expect(run('lights', '50', 0, '0 100\n100 0').headline).toContain('50%')
  expect(run('lights', '300', 0, '0 100\n100 0').headline).toContain('0%')
  expect(() => run('lights', '35', 0, '20 30\n20 50')).toThrow()
})
it('filters out short bursts of water', () => {
  expect(run('leak', '0 10 0 10 0', 3).headline).toContain('No alert')
  expect(run('leak', '0 10 10 10 0', 3).headline).toContain('Alert')
})
it('distinguishes idle from a cycle followed by sustained quiet', () => {
  expect(run('laundry', '0 0 0', 2).headline).toContain('Idle')
  expect(run('laundry', '100 0 100 0', 2).headline).toContain('Running')
  expect(run('laundry', '100 0 0', 2).headline).toContain('Done')
})
it('aligns appliance load with spare sunlight and respects the deadline', () => {
  expect(run('solar', '2 2', 4, '0 1 2 2').headline).toContain('10:00')
  expect(run('solar', '2 2', 2, '0 1 2 2').headline).toContain('08:00')
})
it('uses extra history to separate two routines', () => {
  const d = 'coffee desk code\nguitar desk record\nguitar desk record'
  expect(run('scenes', 'coffee desk', 1, d).headline).toContain('record')
  expect(run('scenes', 'coffee desk', 2, d).headline).toContain('code')
})

it('offers editable examples and varied, runnable scenarios for each household task', () => {
  for (const lab of homeLabs) {
    const rows = lab.data.split('\n')
    expect(new Set(rows).size, lab.id).toBeGreaterThanOrEqual(20)
    expect(new Set(lab.samples).size, lab.id).toBeGreaterThanOrEqual(20)
    expect(lab.samples).toContain(lab.query)
    for (const query of lab.samples ?? []) {
      const result = lab.run(lab.data, query, lab.value)
      expect(result.items.length).toBeGreaterThan(0)
      expect(result.items.every((x) => x.score >= 0 && x.score <= 1)).toBe(true)
    }
    const reordered = rows.slice(1).reverse().join('\n')
    expect(
      lab.run(reordered, lab.query, lab.value).items.length,
    ).toBeGreaterThan(0)
  }
})
