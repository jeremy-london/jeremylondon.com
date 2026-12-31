import { expect, test } from '@playwright/test'

const host = 'http://127.0.0.1:4783'
// Exercise real links, including all six query-based camera lessons. Split the
// directory over the four existing profiles to keep CI time bounded.
const profiles = ['phone', 'compact', 'desktop', 'wide']
test('project files survive a fresh page and reopen in the right lesson',async({ page },info)=>{
  test.setTimeout(180000)
  page.setDefaultTimeout(6000)
  await page.route('**/*',route=>new URL(route.request().url()).origin===host?route.continue():route.abort())
  await page.goto(host+'/lab/')
  const entries=await page.locator('.catalog .entries a').evaluateAll(links=>links.map(a=>[a.dataset.umamiEventProject,a.href]))
  expect(new Set(entries.map(([id])=>id)).size).toBe(50)
  page.on('dialog',dialog=>dialog.accept())
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const projects=entries.filter((_,i)=>i%profiles.length===profiles.indexOf(info.project.name))
  for(const [id,url] of projects){
    await test.step(id,async()=>{
      await page.goto(url)
      const panel=page.locator('[data-project-files="'+id+'"]')
      await expect(panel).toBeVisible()
      if(id==='photos'){
        await page.locator('#demo').click()
        await expect(page.locator('#demo')).toBeEnabled()
      }
      if(id==='motion')await page.getByText('Train one lap',{exact:true}).click()
      if(url.includes('lesson=')){
        await page.getByRole('button',{name:'Load sample examples',exact:true}).click()
        await page.getByRole('button',{name:'Train on drawings'}).click()
      }
      const notice=page.locator('[data-award] button')
      if(await notice.isVisible())await notice.click()
      const expand=async()=>{
        if(!await panel.locator('summary').isVisible())throw Error('Missing save controls for '+id)
        if(await panel.getAttribute('open')===null)await panel.locator('summary').click()
      }
      await expand()
      await panel.locator('[data-file-save]').click()
      await expect(panel.locator('output')).toHaveText('Saved in this browser.')
      await page.reload()
      await expect(panel).toBeVisible()
      await expand()
      await panel.locator('[data-file-open]').click()
      await expect(panel.locator('output')).toHaveText('Project opened.')
      if(id==='motion')await expect(page.locator('.monitor [role=status]')).toContainText('Frame 40')
      if(url.includes('lesson='))await expect(page.getByRole('button',{name:'Try a fresh drawing'})).toBeEnabled()
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),id).toBeLessThanOrEqual(1)
    }).catch(e=>errors.push(id+' '+e.message))
  }
  await page.goto(host+'/lab/')
  await page.locator('[data-saved]').click()
  expect.soft(await page.locator('.catalog .entries a:visible').count()).toBe(projects.length)
  expect(errors).toEqual([])
})
