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

it('describes the models by purpose in the catalog and lab controls', () => {
  const names =
    /\b(?:Blink|Potion|TAMEV|TinyBERT|EfficientNet|Model2Vec|GLiClass|GLiNER|Opir)\b/
  for (const project of projects) expect(project.title).not.toMatch(names)
  for (const path of [
    'components/lesson-carousel',
    'components/camera-lab',
    'pages/stack',
    ...new Set(projects.map((p) => `pages${p.url.split('?')[0]}`)),
  ]) {
    const copy = readFileSync(`src/${path}.astro`, 'utf8').replace(
      /href="https:[^"]+"/g,
      '',
    )
    expect(copy.match(names)?.[0], path).toBeUndefined()
  }
})
