import { expect, it } from 'vitest'
import { policyLabs } from '../src/utils/policy-lab'

function run(id: string, query?: string, value?: number, data?: string) {
  const lab = policyLabs.find((x) => x.id === id)
  if (!lab) throw Error(id)
  return lab.run(data ?? lab.data, query ?? lab.query, value ?? lab.value)
}

it('returns finite scores for every starter and rejects empty data', () => {
  expect(policyLabs).toHaveLength(7)
  for (const lab of policyLabs) {
    for (const value of [lab.min, lab.value, lab.max]) {
      const result = run(lab.id, undefined, value)
      expect(result.items.length).toBeGreaterThan(0)
      expect(result.trace.length).toBeGreaterThanOrEqual(2)
      for (const { score } of result.items)
        expect(score >= 0 && score <= 1).toBe(true)
    }
    expect(() => run(lab.id, undefined, undefined, '')).toThrow()
    expect(() => run(lab.id, '')).toThrow()
  }
})
it('learns instruction labels and flags unfamiliar inputs', () => {
  expect(run('injection').headline).toMatch(/review/i)
  expect(run('injection', 'the camera is on the table').headline).toMatch(
    /description/i,
  )
  expect(run('injection', 'xyzz').headline).toMatch(/review/i)
})
it('moves the moderation boundary', () => {
  expect(run('moderation', undefined, 10).headline).not.toBe(
    run('moderation', undefined, 90).headline,
  )
})
it('teaches new intents and abstains on ambiguous requests', () => {
  expect(
    run(
      'intent',
      'snap sunrise',
      50,
      'shoot | snap sunrise\nplay | tune guitar',
    ).headline,
  ).toContain('shoot')
  expect(run('intent', 'hummingbird').headline).toMatch(/ask/i)
})
it('routes within a token budget or declines', () => {
  expect(run('routing', '1000', 1, 'local | 2 | 90').headline).toMatch(
    /budget/i,
  )
  expect(run('routing', '1000', 3, 'local | 2 | 90').headline).toContain(
    'local',
  )
})
it('schedules parallel jobs and rejects cycles', () => {
  const tasks = 'shoot | 2 | -\nrecord | 4 | -\nedit | 3 | shoot,record'
  expect(run('workflow', 'edit', 2, tasks).headline).toContain('7')
  expect(run('workflow', 'edit', 1, tasks).headline).toContain('9')
  expect(() =>
    run('workflow', 'edit', 2, 'edit | 2 | crop\ncrop | 4 | edit'),
  ).toThrow()
})
it('honors tool limits and explores alternate paths', () => {
  const tools = 'crop | raw | square\nexport | square | print'
  expect(run('planner', 'raw > print', 1, tools).headline).toMatch(/no route/i)
  expect(run('planner', 'raw > print', 2, tools).trace.join(' ')).toContain(
    'crop',
  )
})
it('retrieves matching notes and refuses to invent evidence', () => {
  expect(
    run('retrieval', 'guitar', 1, 'photo light\nguitar amp').detail,
  ).toContain('guitar amp')
  expect(run('retrieval', 'xylophone').headline).toMatch(/no match/i)
})

it('chooses a shorter path even when a cycle and a detour are listed first', () => {
  const graph =
    'crop | raw | square\nundo | square | raw\nexport | square | print\ndirect | raw | print'
  expect(run('planner', 'raw > print', 4, graph).trace).toContain(
    'direct - raw → print',
  )
})
it('keeps the budget comparison in whole numbers and accepts free routes', () => {
  expect(() => run('routing', '0xf')).toThrow()
  expect(
    run('routing', '50', 2, 'local | 0 | 70\nremote | 3 | 70').headline,
  ).toBe('local')
})
it('changes the classification when the visitor changes the labels', () => {
  const data = 'request | snowy forest\nnote | evening city'
  expect(run('injection', 'snowy forest', 50, data).headline).toMatch(/review/i)
  expect(
    run(
      'injection',
      'snowy forest',
      50,
      'note | snowy forest\nrequest | evening city',
    ).headline,
  ).toMatch(/description/i)
})

it('offers at least 20 example rows and different usable scenarios per exercise', () => {
  for (const lab of policyLabs) {
    expect(new Set(lab.data.split('\n')).size).toBeGreaterThanOrEqual(20)
    expect(new Set(lab.samples).size).toBeGreaterThanOrEqual(20)
    for (const query of lab.samples ?? []) {
      const result = lab.run(lab.data, query, lab.value)
      expect(result.headline).toBeTruthy()
      expect(
        result.items.every((item) => item.score >= 0 && item.score <= 1),
      ).toBe(true)
    }
  }
})
