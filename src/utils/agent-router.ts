import { splitExamples } from './blink'
export const tools = ['Wine notes', 'Guitar tuning', 'Shutter speed']
export const examples = [
  [
    'Which wine tastes like cherry?',
    'Find a crisp white wine',
    'Wine with lime and peach notes',
    'Pepper and dark berries in my glass',
    'Match the aroma of strawberry and earth',
    'Which bottle has a smoky finish?',
    'A Riesling with green apple and honey',
    'Find a wine that smells like blackberries',
    'Search tasting notes for toasted oak',
    'White wine with a buttery finish',
    'What pairs lime with white peach?',
    'Which red wine has a hint of pepper?',
    'My glass smells of violets',
    'Compare a cherry aroma with Pinot Noir',
    'Is there vanilla in this Chardonnay?',
    'Suggest a red with a forest floor aroma',
    'Match this bottle to blackberry and spice',
    'Does a Syrah taste like dark fruit?',
    'A glass of dry white with apple',
    'Pick the wine with red fruit',
  ],
  [
    'Tune my guitar',
    'What are the string notes?',
    'Show standard guitar tuning',
    'Set my lowest string to D',
    'Drop D tuning for six strings',
    'Which pitches are standard on guitar?',
    'How do I tune a six string?',
    'Show guitar notes low to high',
    'Lower the sixth guitar string for drop D',
    'List every open string on my guitar',
    'What is the open fifth string tuned to?',
    'Get the Strat back to standard tuning',
    'Which guitar strings change for drop D?',
    'Tune the bass string on my electric guitar',
    'Return my guitar to E standard',
    'Drop D notes from thick to thin',
    'Give me the pitches for my tuner',
    'What comes after E2 on a six string guitar?',
    'I need the note sequence for open strings',
    'How should I tune my acoustic guitar?',
  ],
  [
    'Calculate camera shutter speed',
    'Freeze a rider moving at 800 px/s',
    'Reduce motion blur in a photo',
    'How fast should my exposure be?',
    'What shutter for my Ricoh?',
    'Choose an exposure for a cyclist at 300 px/s',
    'Camera settings for one pixel of blur',
    'How fast to capture a running dog at 700 px/s?',
    'Set shutter time for a snowboarder at 1500 px/s',
    'Avoid blurry photos of moving cars',
    'Find a shutter speed for a concert shot',
    'My camera sees 640 px/s of movement',
    'Which exposure freezes a jumping rider?',
    'Keep motion under one pixel at 420 px/s',
    'Will my shutter stop the action?',
    'Estimate a safe exposure time for 150 px/s',
    'I need a sharper action photo',
    'How quickly should the camera shutter close?',
    'Limit blur when photographing a bike',
    'Use my camera to photograph a bird at 960 px/s',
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
      result = `${best.name} - ${best.note}. Closest of four fictional notes.`
    } else if (choice === 1) {
      result = /\bdrop\s*d\b/i.test(query)
        ? 'Drop D - D2 A2 D3 G3 B3 E4, low to high.'
        : 'Standard - E2 A2 D3 G3 B3 E4, low to high. Ask for drop D to lower the sixth string.'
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
