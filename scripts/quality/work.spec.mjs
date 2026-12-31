import { expect, test } from '@playwright/test'

test('case studies run on demand and keep titles read-only', async ({
  page,
}) => {
  const downloads = []
  page.on('request', (request) => {
    if (request.url().endsWith('.onnx')) downloads.push(request.url())
  })
  await page.goto('http://127.0.0.1:4783/work/')
  const agent = page.locator('work-demo[data-kind=agent]')
  await agent.getByRole('searchbox').press('Enter')
  await expect(agent.locator('a').first()).toHaveText(/context/i)
  await agent.getByRole('button', { name: 'Try drafts' }).click()
  await expect(agent.locator('output')).toContainText('Denied')
  await expect(agent.locator('a')).toHaveCount(0)
  await agent.getByRole('searchbox').fill('<img src=x>')
  await agent.getByRole('button', { name: 'Search' }).click()
  await expect(agent.locator('output')).toContainText('No matches')
  const audio = page.locator('work-demo[data-kind=audio]')
  await expect(audio.locator('output')).toBeEmpty()
  await audio.getByRole('button').click()
  await expect(audio.locator('output')).toContainText('clock advanced')
  await expect(audio.getByRole('button')).toBeEnabled()
  expect(downloads).toEqual([])
  const train = page.locator('work-demo[data-kind=train]')
  await train.getByRole('button', { name: 'Run CPU' }).click()
  await expect(train.locator('[data-run=wasm] b')).toHaveText(
    /^CPU - [\d.]+ ms$/,
    { timeout: 23000 },
  )
  expect(downloads.some((url) => url.endsWith('/ml/train.onnx'))).toBe(true)
  await train.getByRole('button', { name: 'Try GPU' }).click()
  await expect(train.locator('[data-run=webgpu]')).toContainText(
    '128 new dots',
    { timeout: 30000 },
  )
  await expect(train.locator('[data-run=wasm]')).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1)
})
