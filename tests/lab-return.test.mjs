import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { runInNewContext } from 'node:vm'
import { it, expect } from 'vitest'

const code = stripTypeScriptTypes(
  readFileSync('src/components/project-directory.astro', 'utf8')
    .split('<script>')[1]
    .split('</script>')[0],
)
function visit(sessionStorage,keys=[]) {
  const input = { value: '', focus() {} }
  const filters = ['All', 'Home automation', 'Sight & sound', 'Saved'].map(
    (textContent) => ({ textContent, setAttribute() {} }),
  )
  const items = ['lights', 'pose'].map((id, i) => ({
    textContent: id,
    label:{},
    querySelector(){return this.label},
    dataset: { category: filters[i + 1].textContent, umamiEventProject: id },
  }))
  const reset = {}
  const section = {
    querySelector: (s) => ({ input: input, '.reset': reset,'[data-saved]':filters.at(-1) })[s] ?? {},
    querySelectorAll: (s) => (s === '.filters button' ? filters : items),
  }
  runInNewContext(code, {
    document: { querySelector: () => section },
    window:{addEventListener(){}},
    localStorage:{length:keys.length,key:i=>keys[i]},
    sessionStorage,
  })
  return { input, filters, items, reset }
}
it('returns to the filtered directory and resets all controls together', () => {
  const memory = new Map()
  const storage = {
    getItem: (key) => memory.get(key),
    setItem: (key, v) => memory.set(key, v),
    removeItem: (key) => memory.delete(key),
  }
  const a = visit(storage)
  a.filters[1].onclick()
  a.input.value = 'light'
  a.input.oninput()
  const b = visit(storage)
  expect(b.input.value).toBe('light')
  expect(b.items.map((i) => i.hidden)).toEqual([false, true])
  b.input.value = ''
  b.input.oninput()
  expect(b.items[1].hidden).toBe(true)
  b.reset.onclick()
  expect(b.items.every((i) => !i.hidden)).toBe(true)
  expect(visit(storage).input.value).toBe('')
})
it('still filters with unavailable storage', () => {
  const blocked = () => {
    throw Error('blocked')
  }
  const a = visit({ getItem: blocked, setItem: blocked, removeItem: blocked })
  a.filters[2].onclick()
  expect(a.items.map((i) => i.hidden)).toEqual([true, false])
})

import { projects } from '../src/utils/projects'
it('restores each of the 50 cover destinations including camera query variants', () => {
  const carousel = stripTypeScriptTypes(
    readFileSync('src/components/lesson-carousel.astro', 'utf8')
      .split('<script>')[1]
      .split('</script>')[0],
  )
  const tapes = projects.map(({ id, url, name }) => ({
    href: url,
    dataset: { umamiEventProject: id },
    style: { setProperty() {} },
    toggleAttribute() {},
    querySelector: () => ({ textContent: name }),
  }))
  const rack = { classList: { add() {} }, querySelectorAll: () => tapes }
  const launch = { dataset: {} }
  const buttons = [{}, {}]
  const switches = {
    querySelector: () => launch,
    querySelectorAll: () => buttons,
  }
  const arcade = {
    querySelector: (s) => ({ '.rack': rack, '.switches': switches })[s] ?? {},
  }
  const listeners = {}
  const addEventListener = (name, fn) => {
    listeners[name] = fn
  }
  const memory = new Map()
  const storage = {
    getItem: (key) => memory.get(key),
    setItem: (key, v) => memory.set(key, v),
  }
  class Element {
    constructor(id) {
      this.id = id
    }
    closest() {
      return { dataset: { umamiEventProject: this.id } }
    }
  }
  const load = () =>
    runInNewContext(carousel, {
      document: { querySelector: () => arcade, addEventListener },
      window: { addEventListener },
      Element,
      sessionStorage: storage,
    })
  load()
  for (const { id, url } of projects) {
    listeners.click({ target: new Element(id) })
    expect(launch.href).toBe(url)
    launch.href = ''
    load()
    expect(launch.href).toBe(url)
    listeners.pageshow({ persisted: true })
    expect(launch.href).toBe(url)
  }
  buttons[1].onclick()
  expect(launch.href).toBe(projects[0].url)
})

it('identifies saved projects by exact keys, never by other storage',()=>{
  const a=visit({},['london-lab:lights','jl:pass:pose'])
  a.filters.at(-1).onclick()
  expect(a.items.map(item=>item.hidden)).toEqual([false,true])
  a.reset.onclick()
  expect(a.items.every(item=>!item.hidden)).toBe(true)
})
