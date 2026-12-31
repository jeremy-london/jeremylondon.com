import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { webmcpExperiments } from '../src/utils/webmcp-core'
import { workshops } from '../src/utils/workshops'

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
    ...new Set(
      projects.map((p) =>
        workshops.some((w) => w.id === p.id)
          ? 'pages/lab/[experiment]'
          : `pages${p.url.split('?')[0]}`,
      ),
    ),
  ]) {
    const copy = readFileSync(`src/${path}.astro`, 'utf8').replace(
      /href="https:[^"]+"/g,
      '',
    )
    expect(copy.match(names)?.[0], path).toBeUndefined()
  }
})

it('has 50 distinct project covers and destinations', () => {
  expect(new Set(projects.map((p) => p.id)).size).toBe(50)
  expect(new Set(projects.map((p) => p.url)).size).toBe(50)
})

it('runs the editable example behind every new cover', () => {
  expect(workshops).toHaveLength(19)
  for (const w of workshops) {
    expect(w.data.split(/\n/).length, w.id).toBeGreaterThanOrEqual(20)
    expect(w.samples?.length, w.id).toBeGreaterThanOrEqual(20)
    const result = w.run(w.data, w.query, w.value)
    expect(result.headline, w.id).toBeTruthy()
    expect(result.trace.length, w.id).toBeGreaterThan(0)
    expect(result.items.length, w.id).toBeGreaterThan(0)
    for (const item of result.items)
      expect(item.score >= 0 && item.score <= 1, w.id).toBe(true)
  }
})
