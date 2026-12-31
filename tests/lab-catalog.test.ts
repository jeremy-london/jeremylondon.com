import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { webmcpExperiments } from '../src/utils/webmcp-core'

it('gives each project a real route, with no more embedded simulations on the hub', () => {
  const paths = webmcpExperiments.map((item) => item.url)
  for (const name of ['train', 'motion', 'camera', 'safety', 'zero-shot'])
    expect(paths).toContain(`/lab/${name}`)
  expect(readFileSync('src/pages/lab.astro', 'utf8')).not.toContain(
    'BrowserTrainingLab',
  )
  expect(new Set(paths).size).toBe(paths.length)
})

import { projects } from '../src/utils/projects'

it('keeps the visible catalog and agent discovery in sync', () => {
  expect(projects.map((p) => p.id).sort()).toEqual(
    webmcpExperiments.map((p) => p.id).sort(),
  )
  expect(projects.every((p) => p.name && p.title)).toBe(true)
})
