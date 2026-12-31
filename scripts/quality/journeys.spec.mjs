import { expect, test } from '@playwright/test'
const host='http://127.0.0.1:4783'

test('village controls take taps after zooming',async({page},info)=>{
 let calls=0
 await page.route('**/snow-report/conditions.json',route=>{
  calls++
  if(calls===1)return route.fulfill({status:503})
  return route.fulfill({json:{time:Date.now()/1000,rows:[71,3,2,51,0,95,45,1].map((code,id)=>({id,temp:21+id,cloud:86,code,snow:id===2?null:3.4,wind:9+id}))}})
 })
 await page.goto(host+'/')
 await page.getByRole('link',{name:'Explore town',exact:true}).click()
 await expect(page.locator('.bill')).not.toHaveAttribute('inert','')
 await expect(page.locator('.bill a[data-umami-event]:visible')).toHaveCount(1)
 const snow=page.getByRole('button',{name:'Snow report'})
 await snow.click()
 const board=page.getByRole('dialog',{name:/Colorado snow/i})
 await expect(board).toContainText('No recent readings')
 await board.getByRole('button',{name:'Try again'}).click()
 await expect(board).toContainText('21°F')
 await expect(board).toContainText('3.4 in')
 await expect(board).toContainText('Some readings unavailable')
 await expect(board.getByRole('link',{name:/Colorado resort reports/})).toHaveAttribute('href','https://www.coloradoski.com/snow-report/')
 expect(await board.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
 await page.screenshot({path:info.outputPath('snow.png'),scale:'css'})
 await page.keyboard.press('Escape')
 await expect(snow).toBeFocused()
 await snow.click()
 await board.getByRole('button',{name:'Close snow report'}).click()
 expect(calls).toBe(2)
 await page.locator('.town-exits').getByText('Passport').click()
 await page.getByRole('button',{name:'Look behind tree 5'}).click()
 await expect(page.locator('[data-award] b')).toHaveText('Side hit')
 await expect(page.locator('[data-award] a')).toHaveAttribute('href','/passport')
 await page.reload()
 await expect(page.locator('[data-pass-badge]')).toHaveText('1')
 await expect(page.locator('[data-award]')).toBeHidden()
 await expect(page.locator('[data-stamp="trail"] small')).toHaveText('Stamped')
})

test('village buttons clear the roofs on a short phone',async({ page },info)=>{
 const screens={phone:[393,750],compact:[393,750],desktop:[320,568],wide:[430,820]}
 const [width,height]=screens[info.project.name]
 await page.setViewportSize({width,height})
 await page.goto(host+'/')
 await page.getByRole('link',{name:'Explore town',exact:true}).click()
 await page.evaluate(()=>document.fonts.ready)
 await expect(page.locator('.bill')).not.toHaveAttribute('inert','')
 await expect.poll(()=>page.evaluate(()=>Number(document.querySelector('.poster').style.getPropertyValue('--zoom')))).toBeGreaterThan(.99)
 const gap=await page.evaluate(()=>{
  const roofs=Array.from(document.querySelectorAll('.village .shop svg'),svg=>svg.getBoundingClientRect()).filter(rect=>rect.width)
  if(roofs.length<5)throw Error('Missing village buildings')
  return Math.min(...roofs.map(rect=>rect.top))-document.querySelector('.bill').getBoundingClientRect().bottom
 })
 expect(gap).toBeGreaterThanOrEqual(12)
 await page.screenshot({path:info.outputPath('village.png'),scale:'css'})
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
