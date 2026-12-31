import { track } from './analytics'
import {
  type Dataset,
  evaluateNetwork,
  hiddenSize,
  makeSamples,
  type Network,
  type Sample,
} from './browser-model'
import type { Workshop } from './workshop'

const limit = 400_000
const invalid =
  'That file does not fit this project. Check the lesson and file version.'
function requireValid(ok: unknown): asserts ok {
  if (!ok) throw Error(invalid)
}
function exact(
  value: unknown,
  keys: string[],
): asserts value is Record<string, unknown> {
  requireValid(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((key) => Object.hasOwn(value, key)),
  )
}
export function encode(project: string, state: unknown) {
  const text = JSON.stringify({ version: 1, project, state })
  if (new Blob([text]).size > limit)
    throw Error('That project is too large. Trim the examples and try again.')
  return text
}
export function decode(project: string, text: string) {
  requireValid(text.length <= limit)
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    throw Error('Choose a JSON file exported from the lab.')
  }
  exact(file, ['version', 'project', 'state'])
  requireValid(file.version === 1 && file.project === project)
  return file.state
}
function numbers(value: unknown, size: number) {
  requireValid(
    Array.isArray(value) &&
      value.length === size &&
      value.every((n) => Number.isFinite(n) && Math.abs(n) <= 1000),
  )
  return value as number[]
}
export function checkpoint(state: unknown) {
  exact(state, ['dataset', 'batch', 'samples', 'model', 'epoch', 'edited'])
  const { dataset, batch, samples, model, epoch, edited } = state
  requireValid(
    dataset === 'line' ||
      dataset === 'xor' ||
      dataset === 'rings' ||
      dataset === 'shutter',
  )
  requireValid(
    typeof batch === 'number' && [64, 256, 512, 1024].includes(batch),
  )
  requireValid(
    typeof epoch === 'number' &&
      Number.isInteger(epoch) &&
      epoch >= 0 &&
      epoch <= 600 &&
      typeof edited === 'boolean',
  )
  requireValid(
    Array.isArray(samples) && samples.length > 0 && samples.length <= 4096,
  )
  for (const point of samples) {
    exact(point, ['x', 'y', 'label'])
    requireValid(
      [point.x, point.y].every(
        (n) => typeof n === 'number' && Math.abs(n) <= 1,
      ) &&
        (point.label === 0 || point.label === 1),
    )
  }
  exact(model, ['hidden', 'output'])
  requireValid(
    Array.isArray(model.hidden) && model.hidden.length === hiddenSize,
  )
  return {
    dataset: dataset as Dataset,
    batch,
    samples: samples as Sample[],
    epoch,
    edited,
    model: {
      hidden: model.hidden.map((row) => numbers(row, 5)),
      output: numbers(model.output, hiddenSize + 1),
    },
  }
}
export const challengeGoals = { line: 95, xor: 93, shutter: 95, rings: 99 }
export function challenge(model: Network, dataset: Dataset) {
  const target = challengeGoals[dataset]
  const correct = Math.round(
    evaluateNetwork(model, makeSamples(dataset, 100, 87103)).accuracy * 100,
  )
  return { target, correct, passed: correct >= target }
}
export function exercise(state: unknown, lab: Workshop) {
  exact(state, ['data', 'query', 'value'])
  const { data, query, value } = state
  requireValid(
    typeof data === 'string' &&
      data.length <= 4000 &&
      data.trim() &&
      !data.includes('\r'),
  )
  requireValid(
    typeof query === 'string' &&
      query.length <= 600 &&
      query.trim() &&
      !query.includes('\r'),
  )
  requireValid(
    typeof value === 'number' && value >= lab.min && value <= lab.max,
  )
  const step = (value - lab.min) / lab.step
  requireValid(Math.abs(step - Math.round(step)) < 1e-7)
  return { data, query, value }
}

export function projectFiles<T>(
  root: HTMLElement,
  id: string,
  read: () => T,
  validate: (state: unknown) => T,
  apply: (state: T) => void | Promise<void>,
) {
  function get<E extends Element>(parent: HTMLElement, selector: string) {
    const el = parent.querySelector<E>(selector)
    if (!el) throw Error('Missing project control.')
    return el
  }
  const panel = get<HTMLDetailsElement>(root, '[data-project-files]')
  const key = `london-lab:${id}`
  const note = get<HTMLOutputElement>(panel, 'output')
  const button = (name: string) =>
    get<HTMLButtonElement>(panel, `[data-file-${name}]`)
  const input = get<HTMLInputElement>(panel, 'input')
  const saved = button('open'),
    remove = button('remove')
  function refresh() {
    try {
      const exists = localStorage.getItem(key) !== null
      saved.disabled = remove.disabled = !exists
      note.textContent = exists
        ? 'A save is available on this device.'
        : 'No local save yet.'
    } catch {
      note.textContent =
        'Local storage is unavailable. You can still use files.'
    }
  }
  function snapshot() {
    return encode(id, validate(read()))
  }
  function error(reason: unknown) {
    note.textContent =
      reason instanceof Error && !(reason instanceof DOMException)
        ? reason.message
        : 'Storage unavailable. Try downloading a copy instead.'
  }
  async function load(text: string) {
    const state = validate(decode(id, text))
    if (
      !window.confirm(
        'Replace the current work with this project? Your saved copy stays as it is.',
      )
    )
      return
    note.textContent = 'Opening project…'
    await apply(state)
    track('lab-reopen', { project: id })
    note.textContent = 'Project opened.'
  }
  button('save').onclick = () => {
    try {
      const text = snapshot()
      if (
        localStorage.getItem(key) !== null &&
        !window.confirm('Replace the previous save for this lesson?')
      )
        return
      localStorage.setItem(key, text)
      track('lab-save', { project: id })
      refresh()
      note.textContent = 'Saved in this browser.'
    } catch (e) {
      error(e)
    }
  }
  saved.onclick = async () => {
    try {
      const text = localStorage.getItem(key)
      if (!text) return refresh()
      await load(text)
    } catch (e) {
      error(e)
    }
  }
  remove.onclick = () => {
    try {
      if (window.confirm('Delete this lesson’s save from this browser?')) {
        localStorage.removeItem(key)
        refresh()
        note.textContent = 'Local copy deleted. Your open project is unchanged.'
      }
    } catch (e) {
      error(e)
    }
  }
  button('download').onclick = () => {
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(
        new Blob([snapshot()], { type: 'application/json' }),
      )
      link.download = `london-${id}.json`
      link.click()
      track('lab-export', { project: id })
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      note.textContent = 'File ready. Only share it with people you trust.'
    } catch (e) {
      error(e)
    }
  }
  button('import').onclick = () => input.click()
  input.onchange = async () => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      if (file.size > limit || !file.name.toLowerCase().endsWith('.json'))
        throw Error('Choose a lab JSON file up to 400 KB.')
      note.textContent = 'Reading project…'
      await load(await file.text())
      if (note.textContent === 'Reading project…') refresh()
    } catch (e) {
      error(e)
    }
  }
  panel.addEventListener('toggle', () => {
    if (panel.open) refresh()
  })
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === key) refresh()
  })
  panel.dataset.projectFiles = id
  panel.hidden = false
}

export function textSetup(state: unknown) {
  exact(state, ['batches', 'labels', 'message', 'table', 'adapt'])
  const { batches, labels, message, table, adapt } = state
  requireValid(
    Array.isArray(batches) &&
      batches.length === 2 &&
      batches.every(
        (v) => typeof v === 'string' && v.length <= 24100 && !v.includes('\r'),
      ),
  )
  requireValid(
    Array.isArray(labels) &&
      labels.length === 2 &&
      labels.every(
        (v) => typeof v === 'string' && v.length <= 30 && !/[\n\r]/.test(v),
      ),
  )
  requireValid(
    typeof message === 'string' &&
      message.length <= 240 &&
      !/[\n\r]/.test(message),
  )
  requireValid(
    (table === 'blink' || table === 'potion') &&
      (adapt === 'head' || adapt === 'adapter'),
  )
  return {
    batches: batches as string[],
    labels: labels as string[],
    message,
    table,
    adapt,
  }
}

export function sensorSetup(state: unknown) {
  exact(state, ['bank', 'query'])
  const { bank, query } = state
  requireValid(
    typeof bank === 'string' && bank.length <= 2400 && !bank.includes('\r'),
  )
  requireValid(
    typeof query === 'string' && query.length <= 40 && !/[\n\r]/.test(query),
  )
  return { bank, query }
}

export function rushSetup(state: unknown) {
  exact(state, ['training', 'weather', 'cutoff'])
  const { training, weather, cutoff } = state
  requireValid(
    typeof weather === 'boolean' &&
      typeof cutoff === 'number' &&
      Number.isInteger(cutoff) &&
      cutoff >= 0 &&
      cutoff <= 100,
  )
  requireValid(
    Array.isArray(training) && training.length >= 20 && training.length <= 300,
  )
  const days = training.map((day) => {
    exact(day, ['bookings', 'snow', 'rush'])
    const { bookings, snow, rush } = day
    requireValid(
      typeof bookings === 'number' &&
        Number.isInteger(bookings) &&
        bookings >= 10 &&
        bookings <= 90,
    )
    requireValid(
      typeof snow === 'number' &&
        Number.isInteger(snow) &&
        snow >= 0 &&
        snow <= 20,
    )
    requireValid(typeof rush === 'boolean')
    return { bookings, snow, rush }
  })
  return { training: days, weather, cutoff }
}

export function forecastSetup(state: unknown) {
  exact(state, ['week', 'weeks', 'past'])
  const { week, weeks, past } = state
  requireValid(
    typeof week === 'number' &&
      Number.isInteger(week) &&
      week >= 8 &&
      week <= 12,
  )
  requireValid(typeof weeks === 'number' && [3, 5, 7].includes(weeks))
  requireValid(
    Array.isArray(past) &&
      past.length === 7 * weeks &&
      past.every((n) => Number.isInteger(n) && n >= 0 && n <= 1500),
  )
  return { week, weeks, past: past as number[] }
}

export function glideSetup(state: unknown, count: number) {
  exact(state, ['speed', 'curve', 'measurements', 'included', 'index'])
  const { speed, curve, measurements, included, index } = state
  requireValid(
    typeof speed === 'number' &&
      Number.isInteger(speed) &&
      speed >= 5 &&
      speed <= 60,
  )
  requireValid(
    typeof curve === 'boolean' &&
      typeof index === 'number' &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < count,
  )
  requireValid(
    Array.isArray(measurements) &&
      measurements.length === count &&
      measurements.every((n) => Number.isInteger(n) && n >= 0 && n <= 100),
  )
  requireValid(
    Array.isArray(included) &&
      included.length === count &&
      included.every((n) => typeof n === 'boolean') &&
      included.filter(Boolean).length >= 3,
  )
  return {
    speed,
    curve,
    measurements: measurements as number[],
    included: included as boolean[],
    index,
  }
}
