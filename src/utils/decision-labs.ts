export const packs = [
  {
    name: 'After hours',
    requests: [
      'How do I photograph a street scene with my camera?',
      'Which lens for street photography?',
      'How do I tune my guitar strings?',
      'Which amp should I use for electric guitar?',
      'How do I turn a snowboard in powder?',
      'How wide should my snowboard stance be?',
      'How do I freeze a moving subject in a photo?',
      'Where do my fingers go for a guitar chord?',
      'How do you ride through fresh snow?',
      'Can I take photos of a guitar concert?',
      'My camera lens fogs up on the mountain.',
      'Which camera fits in a jacket pocket?',
      'What is an open chord?',
      'Will a heavier string hurt my guitar?',
      'Where can I ride a snowboard in Colorado?',
      'What should I pack for a powder day?',
      'Who can photograph my snowboard?',
      'Can you turn down the amp?',
      'Is my coffee ready?',
      'What time does the train leave?',
    ],
    query: 'How do I photograph a street scene with my camera?',
    labels: [
      'Street photography, camera and lens',
      'Electric guitar chords, strings and amps',
      'Snowboard turns on fresh powder',
    ],
  },
  {
    name: 'Security desk',
    requests: [
      'I lost access to my account and need help signing in.',
      'Where can I report a missing company device?',
      'What does the data retention policy cover?',
      'My company laptop is missing.',
      'Can I delete my account data?',
      'What happens to old privacy requests?',
      'I forgot how to sign in to my account.',
      'I lost my work phone on a train.',
      'How long do you keep old messages?',
      'The sign in page keeps closing.',
      'Who can explain our privacy policy?',
      'I need help with account access.',
      'Can someone help me find my company tablet?',
      'My missing phone had my account app.',
      'Which personal data can I export?',
      'I signed in but my device is missing.',
      'How long do device records stay on file?',
      'How can I recover access after changing devices?',
      'Can I get a new desk chair?',
      'When does the cafeteria open?',
    ],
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
    'Use [demo] as my mailing address.',
    'Please call my phone at [demo].',
    'My private inbox is [demo].',
    'Can you reach me at [demo]?',
    'Send my invoice to [demo].',
    'My backup email is [demo].',
    'Forward the photos to [demo].',
    'Home phone [demo].',
    'Call me at ---- after lunch.',
    'My contact details are ----.',
    'Try this address [demo].',
    'My private line is ----.',
    'Can you email me at [demo]?',
    'Leave a message at [demo].',
  ],
  [
    'The office phone is ringing.',
    'What is the email policy?',
    'Please contact the help desk.',
    'My board is ready.',
    'What number is the room?',
    'The address book is empty.',
    'How can I change my email?',
    'My order is late.',
    'Can I take a private lesson?',
    'I left my phone at home.',
    'Do you offer home delivery?',
    'My room number is [demo].',
    'Order [demo] is ready.',
    'Does the office have a contact form?',
    'Can I use a private room?',
    'Email support was quick.',
    'I changed my password.',
    'What is my booking number?',
    'My home screen froze.',
    'Please confirm the opening hours.',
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
  ['Call me on ----.', true],
  ['My number is ----.', true],
  ['Your rental number is [demo].', false],
  ['Text me at [demo] tomorrow.', true],
  ['The new office is open.', false],
  ['My home phone is ----.', true],
  ['My ticket number is [demo].', false],
  ['Please send it to my private address ----.', true],
  ['Is my lesson private?', false],
  ['Can you forward this to my email [demo]?', true],
  ['I need to update my phone number.', false],
]
export const contactCases = [
  [
    'My mobile is ----.',
    'Leave a voicemail on ----.',
    'Call ---- after the show.',
    'Would you send the receipt to ----?',
    'Our home line is ----.',
    'Can you reach my private inbox at ----?',
    'Text the pickup time to ----.',
    'Use ---- to reach me.',
    'The number to call is ----.',
    'My mailing address is ----.',
  ],
  [
    'My lift pass number is [demo].',
    'The gallery code is [demo].',
    'Please email my invoice for order [demo].',
    'My table number is [demo].',
    'Do you have ticket [demo]?',
    'My order number is [demo].',
    'My phone case comes in size [demo].',
    'Our private room is [demo].',
    'Contact the shop about gear [demo].',
    'Rental confirmation [demo].',
  ],
]
export function trainRedaction(challenge = false) {
  const groups = train.map((group, i) =>
    challenge ? [...group, ...contactCases[i]] : group,
  )
  const weights = features('').map(() => 0)
  function predict(x: number[]) {
    return 1 / (1 + Math.exp(-x.reduce((sum, v, i) => sum + v * weights[i], 0)))
  }
  for (let epoch = 0; epoch < 120; epoch++) {
    groups.forEach((samples, label) => {
      for (const message of samples) {
        const x = features(message)
        const error = (label === 0 ? 1 : 0) - predict(x)
        x.forEach((v, i) => {
          weights[i] += 0.08 * v * error
        })
      }
    })
  }
  return auditSet
    .map(([text, sensitive]) => ({
      text,
      sensitive,
      score: 100 * predict(features(text)),
    }))
    .sort((a, b) => b.score - a.score)
}
export const records = trainRedaction()
export function audit(threshold: number, weight: number, batch = records) {
  const flagged = batch.filter((row) => row.score >= threshold)
  const missed = batch.filter(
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
