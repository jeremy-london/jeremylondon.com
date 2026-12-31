import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (name: string) => readFileSync(`src/${name}`, 'utf8')
it('keeps agent metadata off the normal page loading path', () => {
  const layout = read('layouts/Layout.astro')
  expect(layout).not.toContain('define:vars={{ webmcpBlogIndex')
  expect(layout).toContain('modelContext')
  expect(layout).toContain('/site-tools.js')
})
it('limits edits to vertical sizing while allowing long text to wrap', () => {
  const css = read('styles/field-notes.css')
  expect(css).toMatch(
    /textarea\s*\{[^}]*resize: vertical;[^}]*min-height:[^}]*max-height:/,
  )
})

it('preserves guitar tab columns inside the vertically resizable editor', () => {
  expect(read('pages/lab/tabs.astro')).toContain('wrap="off"')
  expect(read('styles/field-notes.css')).toMatch(
    /textarea\[wrap="off"\]\s*\{[^}]*white-space: pre;/,
  )
})
