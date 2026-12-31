import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (path: string) => readFileSync(path, 'utf8')
it('retains the original footer easter egg and human-facing feed', () => {
  const footer = read('src/components/footer.astro')
  expect(footer).toContain('https://youtu.be/Bz2-49q6DOI?t=2&mode=theatre')
  expect(footer).toContain('/rss/')
})
it('reserves outgoing arrows for external links', () => {
  for (const name of [
    'navbar',
    'summit',
    'post-list',
    'lab-navigation',
    'project-directory',
    'lesson-carousel',
  ]) {
    expect(read(`src/components/${name}.astro`)).not.toContain('↗')
  }
  expect(read('src/components/alpine-title.astro')).not.toContain('JL /')
})
it('uses the same summit mark in the adaptive icon and navigation', () => {
  const svg = read('public/favicon.svg')
  expect(svg).toContain('prefers-color-scheme')
  const path = read('src/components/navbar.astro').match(
    /<path d="([^"]+)"/,
  )?.[1]
  expect(path).toBeTruthy()
  expect(svg).toContain(path)
  expect(read('src/layouts/Layout.astro')).toContain('/favicon.svg')
})
