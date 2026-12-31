import { expect, test } from '@playwright/test'
const host='http://127.0.0.1:4783'

test('village controls take taps after zooming',async({page})=>{
 await page.route('https://api.open-meteo.com/**',route=>route.fulfill({json:{current:{temperature_2m:21,cloud_cover:86,snowfall:1}}}))
 await page.goto(host+'/')
 await page.getByRole('link',{name:'Explore town',exact:true}).click()
 await expect(page.locator('.bill')).not.toHaveAttribute('inert','')
 await expect(page.locator('.bill a[data-umami-event]:visible')).toHaveCount(1)
 await page.getByRole('button',{name:'Mountain weather'}).click()
 await expect(page.locator('.report')).toContainText('21°F')
 await expect(page.getByRole('link',{name:/Colorado snow reports/})).toHaveAttribute('href','https://www.coloradoski.com/snow-report/')
 await page.locator('.town-exits').getByText('Passport').click()
 await page.getByRole('button',{name:'Look behind tree 5'}).click()
 await expect(page.locator('[data-award] b')).toHaveText('Side hit')
 await expect(page.locator('[data-award] a')).toHaveAttribute('href','/passport')
 await page.reload()
 await expect(page.locator('[data-pass-badge]')).toHaveText('1')
 await expect(page.locator('[data-award]')).toBeHidden()
 await expect(page.locator('[data-stamp="trail"] small')).toHaveText('Stamped')
})

test.describe('offline navigation',()=>{
 test.use({serviceWorkers:'allow'})
 test('a saved article reopens from a directory URL',async({page,context,browserName})=>{
  test.skip(browserName!=='chromium','Offline network emulation with service workers runs in Chromium')
  const article=host+'/blog/embeddings-as-a-map-of-meaning'
  await page.goto(article+'/')
  await page.getByRole('button',{name:'Keep offline'}).click()
  await expect(page.getByText(/Saved for offline reading/)).toBeVisible()
  await context.setOffline(true)
  await page.goto(host+'/offline.html')
  await page.getByRole('link',{name:/embeddings as a map of meaning/}).click()
  await expect(page.getByRole('heading',{name:/Embeddings are product plumbing/i})).toBeVisible()
  await page.getByRole('button',{name:'Published policies only'}).click()
  await expect(page.getByText(/Current refund policy ranks first/)).toBeVisible()
 })
})
