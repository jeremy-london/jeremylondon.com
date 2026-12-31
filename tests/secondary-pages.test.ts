import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (page: string) => readFileSync(`src/pages/${page}.astro`, 'utf8')

it('keeps contact and subscription destinations available before scripts run', () => {
  const contact = read('contact')
  expect(contact).toContain('mailto:')
  expect(contact).toContain('Copy email')
  expect(contact).toContain('role="status"')
  const rss = read('rss')
  expect(rss).toContain('href="/rss.xml"')
  expect(rss).toContain('aria-label="Browse posts by year"')
  expect(rss).toContain('address.select()')
})

it('submits a missing page search to the writing archive using its query parameter', () => {
  const page = read('404')
  expect(page).toContain('action="/blog"')
  expect(page).toContain('name="q"')
  expect(page).toContain('href="/lab"')
})

it('bounds graphics checks and removes the stale decision example count', () => {
  const stack = read('stack')
  expect(stack).toContain('Promise.race')
  expect(stack).toContain('clearTimeout')
  expect(stack).not.toContain('Try nine scenarios')
})
