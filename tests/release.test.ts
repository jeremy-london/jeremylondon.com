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

it('keeps arrow-only project controls accessible with destination previews', () => {
  const bar = read('components/lab-navigation.astro')
  expect(bar).not.toContain('Browse and search all')
  expect(bar).not.toContain('<em>')
  expect(bar).toContain('project: ')
  expect(bar).toContain('<strong>{item.name}</strong>')
  expect(bar).not.toContain('text-decoration:underline')
})
it('keeps the narrow menu chevron independent of text baselines', () => {
  expect(read('components/navbar.astro')).not.toContain('⌄')
  expect(read('styles/field-notes.css')).toMatch(
    /\.site-menu nav a \{[^}]*border-radius/,
  )
})

it('links all five employers without a print action', () => {
  const about = read('pages/about.astro')
  for (const name of [
    'Keeper Security',
    'Vody',
    'Lockheed Martin',
    'U.S. Army',
    'White House Communications Agency',
  ]) {
    expect(about).toContain(name)
  }
  expect(about).toContain('@media print')
  expect(about).not.toContain('window.print()')
})

it('keeps the recurring location label in the footer', () => {
  for (const file of [
    'pages/index',
    'pages/about',
    'components/summit',
    'components/theme-control',
    'pages/lab/wine',
  ]) {
    expect(read(`${file}.astro`)).not.toContain('Denver')
  }
  expect(read('components/footer.astro')).toContain('Built in Denver')
})

it('keeps custom select labels on one line with their icons', () => {
  expect(read('pages/lab/review.astro')).not.toMatch(
    /#scenario\s*\{[^}]*display:block/,
  )
  expect(read('styles/combobox.css')).toMatch(/display: inline-flex !important/)
})
it('reserves cabins for the home page', () => {
  expect(read('components/alpine-title.astro')).not.toContain('<Cabin')
  expect(read('components/summit.astro')).toContain('<Cabin')
})

it('associates sliders with their labels when an output comes first', () => {
  for (const page of [
    '[experiment]',
    'energy',
    'signals',
    'review',
    'search',
    'guitar',
  ]) {
    const source = read(`pages/lab/${page}.astro`)
    for (const [, attrs, body] of source.matchAll(
      /<label([^>]*)>([\s\S]*?)<\/label>/g,
    )) {
      if (!/<output[^>]*>[\s\S]*?<input type="range"/.test(body)) continue
      const target = attrs.match(/for=(\S+)/)?.[1]
      expect(target, page).toBeTruthy()
      expect(body, page).toContain(`id=${target}`)
    }
  }
})

it('shares the mobile menu and appearance controls across both headers', () => {
  for (const header of ['navbar', 'summit']) {
    expect(read(`components/${header}.astro`)).toContain('<Navigation')
  }
  const navigation = read('components/navigation.astro')
  expect(navigation).toContain('Menu <svg')
  expect(navigation).toContain('<ThemeController')
  expect(navigation).toContain("label: 'Work'")
})

it('uses a single touch and keyboard target per writing filter', () => {
  const explorer = read('components/blog-explorer.astro')
  expect(explorer).not.toContain('data-combobox-toggle')
  expect(explorer.match(/data-combobox-input/g)).toHaveLength(4)
})

it('avoids dispatching invalid events for untouched fields while typing', () => {
  const form = read('components/contact-form.astro')
  const typing = form
    .split('control.addEventListener("input"')[1]
    .split('control.addEventListener("blur"')[0]
  expect(typing).not.toContain('form.checkValidity()')
})
