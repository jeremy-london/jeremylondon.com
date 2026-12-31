import {experimentGuides} from '../src/utils/experiment-guides'
import {workshops} from '../src/utils/workshops'
import { readFileSync, readdirSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'
import { webmcpExperiments, webmcpPageTargets } from '../src/utils/webmcp-core'

const script = readFileSync('src/utils/site-tools.js', 'utf8')
async function setup(pathname='/', activeLesson) {
  const tools = new Map()
  const assign = vi.fn()
  const dispatchEvent = vi.fn()
  const registerTool = vi.fn((tool) => tools.set(tool.name, tool))
  const window = {
    location: { origin: 'https://example.com', pathname, assign },
    isSecureContext: true,
    addEventListener: vi.fn(),
    matchMedia: () => ({ matches: false }),
  }
  runInNewContext(script, {
    window,
    document: {
      querySelector: (selector) => {
        if(selector !== 'select[data-lesson]') throw Error('Unexpected access')
        return {value: typeof activeLesson==='function'?activeLesson():activeLesson}
      },
      modelContext: { registerTool },
      documentElement: {
        dataset: {
          theme: 'dark',
          themePreference: 'auto',
          season: 'winter',
        },
      },
      dispatchEvent,
    },
    CustomEvent,
    AbortController,
    URL,
    console,
    experimentGuides,
    webmcpPageTargets,
    webmcpExperiments,
    webmcpBlogIndex: [
      {
        id: 'note',
        title: 'An AI note',
        category: 'ai',
        categoryLabel: 'AI',
        tags: [],
        year: '2026',
        month: '2026-09',
      },
    ],
  })
  await new Promise((resolve) => setImmediate(resolve))
  return {
    tools,
    assign,
    dispatchEvent,
    call: (name, input) => tools.get(name).execute(input),
  }
}
it('discovers every lab route without navigation or setting changes', async () => {
  const { call, tools, assign, dispatchEvent } = await setup()
  expect((await call('get_site_directory')).pages.village).toBe('/#village')
  expect(tools.has('set_site_motion')).toBe(false)
  const { experiments } = await call('list_experiments')
  for (const file of readdirSync('src/pages/lab')) {
    if(file==='[experiment].astro'){
      for(const lab of workshops) expect(experiments).toContainEqual(expect.objectContaining({id:lab.id,url:`/lab/${lab.id}`}))
      continue
    }
    expect(
      experiments.some(
        (item) =>
          item.url.split(/[?#]/)[0] === '/lab/' + file.replace('.astro', ''),
      ),
    ).toBe(true)
  }
  expect((await call('get_site_preferences')).theme).toBe('dark')
  expect(tools.get('list_experiments').annotations.readOnlyHint).toBe(true)
  expect(assign).not.toHaveBeenCalled()
  expect(dispatchEvent).not.toHaveBeenCalled()
})
it('opens only indexed posts and named experiments', async () => {
  const { call, assign } = await setup()
  for (const [name, input] of [
    ['open_site_page', { page: 'constructor' }],
    ['open_experiment', { id: '__proto__' }],
    ['open_blog_post', { id: 'https://example.org' }],
  ])
    expect(await call(name, input)).toHaveProperty('error')
  expect(assign).not.toHaveBeenCalled()
  await call('open_experiment', { id: 'finger' })
  expect(assign).toHaveBeenCalledWith('/lab/vision?lesson=finger')
  const { posts } = await call('search_blog_posts', { query: 'a*' })
  await call('open_blog_post', { id: posts[0].id })
  expect(assign).toHaveBeenCalledWith('/blog/note/')
})
it('dispatches only known preference values', async () => {
  const { call, dispatchEvent } = await setup()
  expect(await call('set_site_theme', { theme: 'bad' })).toHaveProperty('error')
  expect(dispatchEvent).not.toHaveBeenCalled()
  for (const [key, value] of [
    ['season', 'summer'],
    ['theme', 'auto'],
  ]) {
    await call('set_site_' + key, { [key]: value })
    expect(dispatchEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'set-' + key, detail: value }),
    )
  }
})

it('explains the active project without reading user examples or starting a device', async () => {
  const {call,tools,assign,dispatchEvent}=await setup('/lab/train/')
  expect(tools.get('describe_current_experiment')?.annotations.readOnlyHint).toBe(true)
  expect(await call('describe_current_experiment')).toMatchObject({id:'train',steps:expect.stringContaining('Train model'),check:expect.stringContaining('shutter')})
  expect(assign).not.toHaveBeenCalled()
  expect(dispatchEvent).not.toHaveBeenCalled()
})

it('describes all 50 active routes and follows lesson changes without reopening the page', async()=>{
 expect(webmcpExperiments.length).toBe(50)
 for(const project of webmcpExperiments){
   const {call,assign,dispatchEvent}=await setup(project.url.split('?')[0],project.id)
   const guide=await call('describe_current_experiment')
   expect(guide.id).toBe(project.id)
   expect(guide.steps?.length,project.id).toBeGreaterThan(25)
   expect(guide.check?.length,project.id).toBeGreaterThan(20)
   expect(assign).not.toHaveBeenCalled()
   expect(dispatchEvent).not.toHaveBeenCalled()
 }
 let lesson='banana'
 const vision=await setup('/lab/vision',()=>lesson)
 expect((await vision.call('describe_current_experiment')).id).toBe('banana')
 lesson='paper'
 expect((await vision.call('describe_current_experiment')).id).toBe('paper')
 const {tools}=await setup('/about')
 expect(tools.has('describe_current_experiment')).toBe(false)
})
