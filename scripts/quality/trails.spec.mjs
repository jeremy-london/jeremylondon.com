import { expect, test } from '@playwright/test'

const host = 'http://127.0.0.1:4783'

test('a trail keeps progress separate from bookmarks', async ({ page }) => {
  await page.goto(host + '/blog/')
  await page
    .getByRole('link', { name: 'Reading trails', exact: true })
    .first()
    .click()
  const tools = page.locator('[data-trail]').first()
  await expect(tools.locator('[data-stop]')).toHaveCount(3)
  await tools.locator('[data-start]').press('Enter')
  const bookmark = page.locator('[data-bookmark]')
  await expect(bookmark).toBeVisible()
  await bookmark.press('Enter')
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  )
  await expect(page.locator('[data-reader-progress]')).toHaveAttribute(
    'aria-valuenow',
    '100',
  )
  await page.goto(host + '/trails/')
  await expect(tools.locator('[data-start]')).toHaveText('Continue trail')
  await expect(tools.locator('[data-stop]').first()).toContainText('Finished')
  await expect(page.locator('#history li')).toHaveCount(1)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Clear history' }).click()
  await expect(page.locator('#history li')).toHaveCount(0)
  await expect(tools.locator('[data-start]')).toHaveText('Start trail')
  await page.locator('#bookmarks li button').press('Enter')
  await expect(page.locator('#bookmarks li')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('#bookmarks p')).toBeVisible()
  await expect(page.locator('#history p')).toBeVisible()
})

test('reading history resumes at partial progress', async ({ page }) => {
  await page.goto(host + '/blog/embeddings-as-a-map-of-meaning/')
  const meter = page.locator('[data-reader-progress]')
  await page.evaluate(() => {
    const start = document
      .querySelector('[data-reader]')
      .getBoundingClientRect().top
    const bottom = document
      .querySelector('[data-reading-content]')
      .getBoundingClientRect().bottom
    window.scrollTo({
      top: scrollY + start + (bottom - start - innerHeight * 0.85) * 0.5,
      behavior: 'instant',
    })
  })
  await expect(meter).toHaveAttribute('aria-valuenow', /^(49|50|51)$/)
  await page.goto(host + '/trails/')
  await expect(page.locator('#history li a')).toHaveAttribute(
    'href',
    /#continue$/,
  )
  await page.locator('#history li a').click()
  await expect(meter).toHaveAttribute('aria-valuenow', /^[45]\d$/)
})
