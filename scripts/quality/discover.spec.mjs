import { expect, test } from '@playwright/test'
const site='http://127.0.0.1:4783'
test('site search opens on demand and reaches each challenge',async({page},info)=>{
 let calls=0
 page.on('request',req=>{if(req.url().endsWith('/find.json'))calls++})
 await page.goto(site+'/')
 expect(calls).toBe(0)
 if(info.project.use.isMobile){
  await page.locator('.site-menu summary').click()
  await page.locator('.mobile-find').click()
 }else await page.keyboard.press('Control+k')
 const field=page.locator('#finder input')
 await expect(field).toBeFocused()
 await field.fill('model challenges')
 const first=page.locator('#finder nav a').first()
 await expect(first).toHaveAttribute('href','/challenges/')
 expect(calls).toBe(1)
 await field.press('ArrowDown')
 await expect(first).toBeFocused()
 await page.keyboard.press('Enter')
 await expect(page.locator('.missions')).toBeVisible()
 for(const button of await page.locator('[data-mission]').all()){
  await button.click()
  for(const slider of await page.locator('.missions input').all())await slider.press('End')
  await page.locator('.run').click()
  await expect(button).toHaveClass(/won/)
 }
 await page.reload()
 await expect(page.locator('.won')).toHaveCount(3)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 await page.screenshot({path:info.outputPath('challenges.png'),scale:'css'})
})
test('timeline advances by tap and keyboard',async({page},info)=>{
 await page.goto(site+'/about/')
 const strip=page.locator('.reel')
 await strip.scrollIntoViewIfNeeded()
 await page.getByRole('button',{name:'Next frame'}).click()
 await expect(page.locator('#timeline output')).toHaveText('2 / 7')
 await strip.press('ArrowLeft')
 await expect(page.locator('#timeline output')).toHaveText('1 / 7')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 await page.screenshot({path:info.outputPath('timeline.png'),scale:'css'})
 for(let i=2;i<=7;i++){
  await page.getByRole('button',{name:'Next frame'}).click()
  await expect(page.locator('#timeline output')).toHaveText(i+' / 7')
 }
 await expect(page.getByRole('button',{name:'Next frame'})).toBeDisabled()
})
