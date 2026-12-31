import { expect, test } from '@playwright/test'

const host = 'http://127.0.0.1:4783'

async function capture(page, info, name) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  await page.screenshot({ path: info.outputPath(name + '.png'), scale: 'css' })
}

test('Workbench experiments respond to the keyboard', async ({page}, info) => {
  await page.goto(host + '/now/')
  await page.getByRole('link', {name: 'Explore the workbench'}).click()
  await expect(page.locator('[data-distance]')).toContainText('4 turns')
  await page.locator('[data-turns]').press('ArrowRight')
  await expect(page.locator('[data-distance]')).toContainText('5 turns')
  await page.getByRole('button', {name: 'Ride the line'}).click()
  await capture(page, info, 'workbench')
  for (let i=0; i<12; i++) await page.locator('[data-fret]').press('ArrowRight')
  await expect(page.locator('[data-frequency]')).toContainText('164.82 Hz / 50%')
  await expect(page.locator('[data-decision]')).toContainText('Board')
  await page.locator('[data-votes]').press('ArrowRight')
  await expect(page.locator('[data-decision]')).toContainText('3 votes / Camera')
  await page.getByRole('link', {name: 'What I’m working on now'}).click()
  await expect(page).toHaveURL(/\/now\/?$/)
})

test('Compare an edited print, download and reset', async ({page, browserName}, info) => {
  await page.goto(host + '/photography/')
  await expect(page.locator('[data-export]')).toBeEnabled()
  await page.getByRole('button', {name: 'Silver', exact: true}).click()
  await expect(page.locator('[data-rendered]')).toBeVisible()
  await page.locator('[data-exposure]').press('ArrowRight')
  await expect(page.locator('[data-level]')).toHaveText('0.1 EV')
  await page.locator('[data-grain]').press('ArrowRight')
  await expect(page.locator('[data-texture]')).toHaveText('1')
  await page.locator('[data-split]').press('ArrowRight')
  await expect(page.locator('[data-divider]')).toBeVisible()
  await page.locator('[data-split]').press('End')
  await expect(page.locator('[data-divider]')).toBeHidden()
  await capture(page, info, 'darkroom')
  if (browserName === 'chromium') {
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export]').click()])
    expect(await file.failure()).toBeNull()
    await expect(page.locator('[data-print-message]')).toContainText('JPEG ready')
  }
  await page.locator('[data-reset]').click()
  await expect(page.locator('[data-rendered]')).toBeHidden()
  await expect(page.locator('[data-exposure]')).toHaveValue('0')
  await expect(page.locator('[data-grain]')).toHaveValue('0')
})
