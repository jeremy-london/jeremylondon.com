import { splitExamples } from './blink'
export const tools = ['Wine notes', 'Guitar tuning', 'Shutter speed']
export const examples = [
  [
    'Which wine tastes like cherry?',
    'Find a crisp white wine',
    'Wine with lime and peach notes',
    'Pepper and dark berries in my glass',
    'Match the aroma of strawberry and earth',
  ],
  [
    'Tune my guitar',
    'What are the string notes?',
    'Show standard guitar tuning',
    'Set my lowest string to D',
    'Drop D tuning for six strings',
  ],
  [
    'Calculate camera shutter speed',
    'Freeze a rider moving at 800 px/s',
    'Reduce motion blur in a photo',
    'How fast should my exposure be?',
    'What shutter for my Ricoh?',
  ],
]
const holdouts = [
  'A red wine with notes of berry',
  'A glass of wine with citrus aromas',
  'Guitar strings in drop D',
  'What is standard tuning?',
  'How do I freeze motion in a photo?',
  'Shutter for a camera at 250 px/s',
]
const wines = [
  ['Pinot Noir', 'Strawberry, red cherry and damp forest floor'],
  ['Syrah', 'Blackberries, pepper, smoked meat and violet'],
  ['Riesling', 'Lime, white peach, honey and green apple'],
  ['Chardonnay', 'Toasted oak, butter, vanilla and ripe apple'],
]

function dot(a: Float32Array, b: Float32Array) {
  return a.reduce((sum, x, i) => sum + x * b[i], 0)
}
export function fitRouter(lines: string[], embed: (s: string) => Float32Array) {
  if (lines.length !== tools.length)
    throw Error('Provide examples for all three tools.')
  const groups = splitExamples([...lines, holdouts.join('\n')]).slice(
    0,
    tools.length,
  )
  const centers = groups.map((group) => {
    const center = new Float32Array(256)
    for (const example of group) {
      const x = embed(example)
      for (let j = 0; j < x.length; j++) center[j] += x[j]
    }
    const length = Math.hypot(...center)
    if (!length) throw Error('Try different examples.')
    return center.map((x) => x / length)
  })
  const bottles = wines.map(([name, note]) => ({ name, note, x: embed(note) }))
  function decide(query: string) {
    const vector = embed(query)
    const ranked = centers
      .map((center, index) => ({ index, similarity: dot(center, vector) }))
      .sort((a, b) => b.similarity - a.similarity)
    const [top, next] = ranked
    const gap = top.similarity - next.similarity
    const choice = top.similarity < 0.3 || gap < 0.08 ? null : top.index
    let result = 'No tool ran. Try naming one task more clearly.'
    if (choice === 0) {
      const best = bottles
        .map((b) => ({ ...b, value: dot(b.x, vector) }))
        .sort((a, b) => b.value - a.value)[0]
      result = `${best.name} · ${best.note}. Closest of four fictional notes.`
    } else if (choice === 1) {
      result = /\bdrop\s*d\b/i.test(query)
        ? 'Drop D · D2 A2 D3 G3 B3 E4, low to high.'
        : 'Standard · E2 A2 D3 G3 B3 E4, low to high. Ask for drop D to lower the sixth string.'
    } else if (choice === 2) {
      const match = query.match(/(?:^|\s)([1-9]\d{0,4})\s*px\/s\b/i)
      result = match
        ? 'At ' +
          match[1] +
          ' px/s, use 1/' +
          match[1] +
          ' s or faster for at most one pixel of motion. Assumes constant speed and a steady camera.'
        : 'Add a speed from 1 to 99999 px/s, such as 500 px/s.'
    }
    return { ranked, gap, choice, result }
  }
  const validation = holdouts.map((query, i) => ({
    query,
    expected: Math.floor(i / 2),
    prediction: decide(query).choice,
  }))
  return { decide, validation }
}
