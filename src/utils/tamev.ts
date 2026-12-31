import type * as Ort from 'onnxruntime-web'
export const cases = [
  {
    mode: 'choice',
    title: 'Choose',
    state: 'My electric guitar buzzes when I plug it into my amplifier.',
    question: 'Which topic best describes this message?',
    options: [
      'Cameras and photography',
      'Guitars and music',
      'Snowboarding and winter sports',
    ],
    hint: 'Replace the guitar problem with a question about your camera. Does the winner change?',
  },
  {
    mode: 'null',
    title: 'Ask if unsure',
    state: 'What time do you open?',
    question: 'Which shop should handle this request?',
    options: ['Camera repair', 'Snowboard rentals', 'Guitar lessons'],
    hint: 'Raise the cutoff until the model passes. Then add “I need a snowboard” to the request. Is the evidence stronger?',
  },
  {
    mode: 'score',
    title: 'Rate',
    state: 'The photos came out beautifully. I love this little camera!',
    question: 'How positive is this review?',
    options: [
      'Very negative',
      'Negative',
      'Neutral',
      'Positive',
      'Very positive',
    ],
    hint: 'Replace the praise with a complaint. Compare the weighted score and the most likely rating.',
  },
]
export function decision(mode: string, p: number[], threshold: number) {
  if (mode === 'score') return p.reduce((sum, n, i) => sum + n * (i + 1), 0)
  const top = Math.max(...p)
  return mode === 'null' && top < threshold ? null : p.indexOf(top)
}
// English uncased WordPiece. Unrecognized words become a single [UNK].
export function tokenizer(vocab: string) {
  const ids = new Map(
    vocab
      .trimEnd()
      .split('\n')
      .map((x, i) => [x, i]),
  )
  if (ids.size !== 30522 || ids.get('[CLS]') !== 101)
    throw Error('Invalid vocabulary')
  return (text: string, max: number) => {
    const result = [101]
    const words =
      text
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Mn}/gu, '')
        .match(/[a-z0-9]+|[^\sa-z0-9]/gu) ?? []
    for (const word of words) {
      const pieces: number[] = []
      let start = 0
      while (start < word.length) {
        let end = word.length
        while (
          end > start &&
          !ids.has((start ? '##' : '') + word.slice(start, end))
        )
          end--
        if (start === end || word.length > 100) {
          pieces.splice(0, pieces.length, 100)
          break
        }
        pieces.push(
          ids.get((start ? '##' : '') + word.slice(start, end)) ?? 100,
        )
        start = end
      }
      result.push(...pieces)
      if (result.length >= max - 1) break
    }
    return [...result.slice(0, max - 1), 102]
  }
}
export async function infer(
  ort: typeof Ort,
  session: Ort.InferenceSession,
  encode: ReturnType<typeof tokenizer>,
  state: string,
  question: string,
  options: string[],
) {
  const context = encode(`${state}\n${question}`, 128)
  const rows = options.map((x) => encode(x, 48))
  const width = Math.max(...rows.map((row) => row.length))
  const values = rows.flatMap((r) => r.concat(Array(width - r.length).fill(0)))
  function tensor(arr: number[], shape: number[]) {
    return new ort.Tensor('int64', BigInt64Array.from(arr, BigInt), shape)
  }
  const ctx = [1, context.length],
    opt = [1, rows.length, width]
  const { probs } = await session.run({
    ctx_input_ids: tensor(context, ctx),
    ctx_attention_mask: tensor(
      context.map(() => 1),
      ctx,
    ),
    opt_input_ids: tensor(values, opt),
    opt_attention_mask: tensor(
      values.map((id) => Number(id !== 0)),
      opt,
    ),
  })
  // Per-option-count adjustment from the pinned TAMEV configuration.
  const exponent = rows.length === 3 ? 1.094 : rows.length === 5 ? 1.2479 : 1
  const p = Array.from(
    probs.data as Float32Array,
    (n) => Math.max(1e-12, n) ** exponent,
  )
  const sum = p.reduce((x, y) => x + y, 0)
  if (!Number.isFinite(sum) || p.length !== options.length)
    throw Error('Invalid model output')
  return p.map((n) => n / sum)
}
export async function loadTamev() {
  const ort = await import('onnxruntime-web/wasm')
  if (import.meta.env.DEV) {
    const asset = await import(
      'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
    )
    ort.env.wasm.wasmPaths = {
      wasm: new URL(asset.default, location.href).href,
    }
  }
  ort.env.wasm.numThreads = 1
  const words = await fetch('/ml/tamev/vocab.txt')
  if (!words.ok) throw Error('Missing vocabulary')
  const encode = tokenizer(await words.text())
  const session = await ort.InferenceSession.create(
    '/ml/tamev/model_int8_web.onnx',
    { executionProviders: ['wasm'] },
  )
  return (state: string, question: string, options: string[]) =>
    infer(ort, session, encode, state, question, options)
}

export const scenarios = [
  [
    { ...cases[0], name: 'After-hours topics' },
    {
      ...cases[0],
      name: 'Support queue',
      state:
        'I was charged twice for my snowboard rental. Can you refund the extra payment?',
      question: 'Which team should handle the request?',
      options: ['Billing and refunds', 'Account access', 'Equipment repairs'],
      hint: 'Change the complaint to a broken binding. Does the message reach repairs? No request is actually routed.',
    },
    {
      ...cases[0],
      name: 'Photo library',
      state:
        'A guitarist plays an electric guitar on stage in front of a crowd.',
      question: 'Which topic best describes the photograph?',
      options: [
        'Guitars and live music',
        'Snowboarding and winter sports',
        'Food and wine',
      ],
      hint: 'Try “A snowboarder carving turns on fresh mountain snow.” Does the prediction match the caption? Only text is analyzed.',
    },
  ],
  [
    { ...cases[1], name: 'Shop hours' },
    {
      ...cases[1],
      name: 'Agent action gate',
      state: 'Can you take care of that for me?',
      question: 'Which action did the user request?',
      options: [
        'Search the photo library',
        'Check the calendar',
        'Look up the weather',
      ],
      hint: 'Try “Find a photo of my guitar”. Raise the threshold to require stronger evidence. This simulates a decision only. It never calls a tool.',
    },
    {
      ...cases[1],
      name: 'Lost and found',
      state: 'I left something behind yesterday.',
      question: 'Which found item matches the report?',
      options: ['A black camera', 'A pair of gloves', 'A guitar case'],
      hint: 'Add “I lost my black camera.” How high can you set the cutoff before the app asks for clarification?',
    },
  ],
  [
    { ...cases[2], name: 'Camera review' },
    {
      ...cases[2],
      name: 'Wine sentiment',
      state: 'This wine tastes harsh and bitter. I regret buying it.',
      hint: 'Try “I loved the bright cherry flavor but the finish was bitter.” Does the distribution spread out? This scores the writing, not the wine.',
    },
    {
      ...cases[2],
      name: 'Concert review',
      state:
        'The guitar solo was beautiful, but I could barely hear the singer.',
      hint: 'Remove the complaint about the singer. Does the number change? Check whether a middle score hides two competing opinions.',
    },
  ],
]
