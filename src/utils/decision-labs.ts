export const packs = [
  {
    name: 'After hours',
    query: 'How do I photograph a street scene with my camera?',
    labels: [
      'Street photography, camera and lens',
      'Electric guitar chords, strings and amps',
      'Snowboard turns on fresh powder',
    ],
  },
  {
    name: 'Security desk',
    query: 'I lost access to my account and need help signing in.',
    labels: [
      'Account access and sign in support',
      'Lost or missing company devices',
      'Questions about data privacy and retention',
    ],
  },
]
export function matchTopic(
  embed: (text: string) => Float32Array,
  query: string,
  labels: string[],
) {
  if (!query.trim() || labels.some((label) => !label.trim()))
    throw Error('Fill in the request and every label.')
  const request = embed(query)
  const scores = labels.map((label) =>
    embed(label).reduce((sum, n, i) => sum + n * request[i], 0),
  )
  const [first, second] = scores
    .map((score, index) => ({ score, index }))
    .sort((a, b) => b.score - a.score)
  const margin = first.score - second.score
  const winner = first.score < 0.28 || margin < 0.07 ? null : first.index
  return { scores, winner, margin }
}

// Fictional training text and independent audit messages. No external inputs.
const train = [
  [
    'My private phone number is [demo].',
    'Contact me at [demo].',
    'My home address is [demo].',
    'Here is a private email [demo].',
    'My email address is [demo].',
    'My number is [demo].',
  ],
  [
    'The office phone is ringing.',
    'What is the email policy?',
    'Please contact the help desk.',
    'My board is ready.',
    'What number is the room?',
    'The address book is empty.',
  ],
]
function features(text: string) {
  return [
    1,
    ...[
      /\bmy\b/i,
      /phone|address|email|number|contact/i,
      /private|home/i,
      /\[demo\]/i,
      /\?/,
    ].map((p) => Number(p.test(text))),
  ]
}
const weights = features('').map(() => 0)
function predict(x: number[]) {
  return 1 / (1 + Math.exp(-x.reduce((sum, v, i) => sum + v * weights[i], 0)))
}
for (let epoch = 0; epoch < 120; epoch++) {
  train.forEach((samples, label) => {
    for (const message of samples) {
      const x = features(message)
      const error = (label === 0 ? 1 : 0) - predict(x)
      x.forEach((v, i) => {
        weights[i] += 0.08 * v * error
      })
    }
  })
}
const auditSet: [string, boolean][] = [
  ['My private address is [demo].', true],
  ['Phone number for me [demo].', true],
  ['Reach me at [demo].', true],
  ['Use my home line.', false],
  ['My email app is open.', false],
  ['Is my private number visible?', false],
  ['Send it to my email [demo].', true],
  ['We open on Friday.', false],
  ['My address changed.', false],
  ['Call me on ••••.', true],
  ['My number is ••••.', true],
  ['Your rental number is [demo].', false],
]
export const records = auditSet
  .map(([text, sensitive]) => ({
    text,
    sensitive,
    score: 100 * predict(features(text)),
  }))
  .sort((a, b) => b.score - a.score)
export function audit(threshold: number, weight: number) {
  const flagged = records.filter((row) => row.score >= threshold)
  const missed = records.filter(
    (row) => row.sensitive && row.score < threshold,
  ).length
  const extra = flagged.filter((row) => !row.sensitive).length
  const hits = flagged.length - extra
  return {
    missed,
    extra,
    hits,
    precision: flagged.length ? hits / flagged.length : null,
    recall: hits / (hits + missed),
    cost: extra + weight * missed,
  }
}
export function progress(action: 'start' | 'complete' | 'error') {
  window.dispatchEvent(new CustomEvent('lab-progress', { detail: { action } }))
}
