import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import sharp from 'sharp'

const routes = [
  '',
  'blog',
  'lab',
  'lab/guitar',
  'lab/review',
  'photography',
  'passport',
  'about',
  'contact',
  'stack',
  'now',
  'work',
]
const previous = process.env.QUALITY_BASE

async function capture(page, info, route, port, label) {
  const url = `http://127.0.0.1:${port}/${route ? route + '/' : ''}`
  const response = await page.goto(url)
  expect(response.status()).toBe(200)
  const html = page.locator('html')
  for (const key of ['theme', 'season']) {
    await expect(html).toHaveAttribute(
      `data-${key}`,
      info.project.metadata[key],
    )
  }
  await page.evaluate(() => document.fonts.ready)
  if (!route && info.project.use.browserName === 'chromium') {
    // Measure the initial render before screenshots alter animations or axe adds nodes.
    const shifts = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return window.homeShifts
    })
    const total = shifts.reduce((sum, entry) => sum + entry.value, 0)
    console.log(`Homepage load shifts ${info.project.name} ${label}: ${total}`, shifts)
    if (label === 'current') expect.soft(total).toBeLessThanOrEqual(0.1)
  }
  const shot = await page.screenshot({
    path: info.outputPath(`${label}.png`),
    animations: 'disabled',
    scale: 'css',
  })
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  writeFileSync(
    info.outputPath(`${label}-accessibility.json`),
    JSON.stringify(violations, null, 2),
  )
  const issues = new Map(
    violations
      .filter((v) => ['critical', 'serious'].includes(v.impact))
      .map((v) => [v.id, v.nodes.length]),
  )
  return { shot, issues }
}

async function compare(before, after) {
  const [left, right] = await Promise.all(
    [before, after].map((png) => sharp(png).removeAlpha().raw().toBuffer()),
  )
  let changed = 0
  for (let i = 0; i < left.length; i += 3) {
    if (
      Math.abs(left[i] - right[i]) +
        Math.abs(left[i + 1] - right[i + 1]) +
        Math.abs(left[i + 2] - right[i + 2]) >
      95
    )
      changed++
  }
  return (300 * changed) / left.length
}

for (const route of routes) {
  test(route ? `${route}/` : '/', async ({ page }, info) => {
    await page.addInitScript(({ theme, season }) => {
      localStorage.setItem('theme', theme)
      localStorage.setItem('jl:season', season)
    }, info.project.metadata)
    if (!route && info.project.use.browserName === 'chromium') {
      await page.addInitScript(() => {
        window.homeShifts = []
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.homeShifts.push({
              value: entry.value,
              sources: entry.sources.map(({ node }) => node?.nodeName),
            })
          }
        }).observe({ type: 'layout-shift', buffered: true })
      })
    }
    // Keep analytics, weather and third-party services out of CI.
    const models = new Set()
    await page.route('**/*', (request) => {
      const url = new URL(request.request().url())
      if (url.hostname !== '127.0.0.1') return request.abort()
      if (
        url.port === '4783' &&
        (/\.(wasm|onnx)$/.test(url.pathname) || url.pathname.startsWith('/ml/'))
      ) {
        models.add(url.pathname)
      }
      return request.continue()
    })
    const before =
      previous && existsSync(join(previous, route, 'index.html'))
        ? await capture(page, info, route, 4784, 'before')
        : null
    const current = await capture(page, info, route, 4783, 'current')
    if (before) {
      const diff = await compare(before.shot, current.shot)
      const message = `${info.project.name} /${route}: ${diff.toFixed(1)}% of pixels changed`
      // Moving scenes and editorial changes need review, not automatic rejection.
      console.log(
        diff > 5 ? `::warning::${message} - review both screenshots` : message,
      )
    }
    for (const [rule, count] of current.issues) {
      const known = before?.issues.get(rule) ?? 0
      expect
        .soft(count, `${rule} on /${route} (see accessibility report)`)
        .toBeLessThanOrEqual(known)
    }
    expect
      .soft([...models], 'Do not load an ML engine before interaction')
      .toEqual([])
    const { overflow, pixels, scripts } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      pixels: [...document.querySelectorAll('canvas')].reduce(
        (sum, el) => sum + el.width * el.height,
        0,
      ),
      scripts: performance
        .getEntriesByType('resource')
        .filter((entry) => new URL(entry.name).pathname.endsWith('.js'))
        .reduce((sum, entry) => sum + entry.decodedBodySize, 0),
    }))
    expect
      .soft(pixels, 'Combined canvas backing pixels')
      .toBeLessThanOrEqual(4_000_000)
    expect
      .soft(scripts, 'Initial decoded JavaScript bytes')
      .toBeLessThanOrEqual(512 * 1024)
    expect
      .soft(overflow, 'Horizontal page overflow in CSS pixels')
      .toBeLessThanOrEqual(1)
    await expect(page.locator('main')).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
    if (route === 'photography') {
      const frame = page
        .getByRole('group', { name: 'Contact sheet' })
        .locator('[aria-pressed=true]')
      const first = await frame.getAttribute('aria-label')
      await page.getByRole('button', { name: 'Next frame' }).click()
      await expect(frame).not.toHaveAttribute('aria-label', first)
      await page.goto('http://127.0.0.1:4783/passport/')
      await expect(page.locator('[data-stamp="photo"] small')).toHaveText(
        'Stamped',
      )
      await page.reload()
      await expect(page.locator('[data-pass-count]').first()).toHaveText(
        '1 / 7',
      )
    }
  })
}
