import { fitTokens, tokenize } from './tiny-attention'
import type { Workshop } from './workshop'

function check(data: string, query: string) {
  if (!data.trim() || !query.trim())
    throw Error('Fill in both fields before you run this.')
  if (data.length > 4000 || query.length > 600)
    throw Error('Use up to 4,000 characters for examples and 600 for the test.')
}

function encode(text: string, terms: string[]) {
  const sorted = [...terms].sort((a, b) => b.length - a.length)
  const out: string[] = []
  for (let i = 0; i < text.length; ) {
    const next =
      sorted.find((t) => text.startsWith(t, i)) ??
      String.fromCodePoint(text.codePointAt(i) ?? 0xfffd)
    out.push(next)
    i += next.length
  }
  return out
}

const visible = (s: string) =>
  s.replaceAll(' ', '␣').replaceAll('\n', '↵').replaceAll('\t', '⇥')
function display(parts: string[], trace: string[]) {
  const ids = new Map<string, number>()
  const counts = new Map<string, number>()
  for (const part of parts) {
    if (!ids.has(part)) ids.set(part, ids.size)
    counts.set(part, (counts.get(part) ?? 0) + 1)
  }
  return {
    headline: parts.length === 1 ? '1 token' : `${parts.length} tokens`,
    detail: parts.map(visible).join(' | '),
    items: [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([t, count]) => ({
        label: `#${ids.get(t)} ${visible(t)} × ${count}`,
        score: count / parts.length,
      })),
    trace: [
      ...trace,
      'IDs here follow first appearance in this test. Bars show the share of all tokens. ␣ marks a space and ↵ a line break.',
    ],
  }
}

// A character-based variant of byte pair encoding. Replay learned merges in rank order.
function pairs(data: string, query: string, budget: number) {
  let train = Array.from(data)
  let test = Array.from(query)
  const history: string[] = []
  for (let step = 0; step < budget; step++) {
    const frequencies = new Map<string, number>()
    let best = 1
    let a = '',
      b = ''
    for (let i = 1; i < train.length; i++) {
      const left = train[i - 1],
        right = train[i]
      if (/\s/u.test(left) || /\s/u.test(right)) continue
      const key = `${left.length}_${left}${right}`
      const count = (frequencies.get(key) ?? 0) + 1
      frequencies.set(key, count)
      if (count > best) {
        best = count
        a = left
        b = right
      }
    }
    if (!a) break
    const merge = (list: string[]) => {
      const out: string[] = []
      for (let i = 0; i < list.length; i++) {
        if (list[i] === a && list[i + 1] === b) {
          out.push(a + b)
          i++
        } else out.push(list[i])
      }
      return out
    }
    train = merge(train)
    test = merge(test)
    history.push(`${a} + ${b} → ${a}${b}`)
  }
  return { test, history }
}

export const vocabLabs: Workshop[] = [
  {
    id: 'split',
    extraName: 'Overlapping words',
    extraData: 'snowfall\nfall\nsnowfalls\nsnowbank\nbank\n❄️',
    extraQuery: 'Denver snowfall snowfalls ❄️',
    extraValue: 32,
    name: 'Token lens',
    title: 'Build a tokenizer and see how it cuts a sentence into pieces.',
    lesson:
      'A model reads numbers. First, a tokenizer finds pieces in its vocabulary and gives each piece an ID. This version picks the longest match, starting at the left.',
    dataLabel: 'Vocabulary, one piece per line',
    data: [
      'snow',
      'board',
      'er',
      'snowboard',
      'snowboarder',
      'Denver',
      '🏂',
      'ing',
      'ed',
      'powder',
      'day',
      'pow',
      'der',
      'lift',
      'chair',
      'chairlift',
      'camera',
      'café',
      'riff',
      'finger',
      'pick',
      'guitar',
      'fingerpick',
      'sunrise',
    ].join('\n'),
    samples: [
      'snow board',
      'snowboarder',
      'snowboarders',
      'Denver snowboarders',
      '🏂🏂',
      'Snowboard',
      'snowboarding',
      'powder day',
      'powderday',
      'board meeting',
      'chairlift',
      'lift chair',
      'camera-ready',
      'café',
      'cafe',
      'fingerpicking',
      'guitar riff',
      'picked',
      'sunrise in Denver',
      'snow🏂snow',
    ],
    queryLabel: 'Text to split',
    query: 'Denver snowboarder 🏂',
    knob: 'Use the first N pieces',
    min: 1,
    max: 40,
    step: 1,
    value: 4,
    action: 'Split text',
    challenge:
      'Move from four to five pieces. What happens to “er”? Add your name to the first line and try it with different capitalization.',
    run(data, query, value) {
      check(data, query)
      const terms = data
        .split(/\r?\n/)
        .filter((t) => t.trim())
        .slice(0, value)
      const parts = encode(query, terms)
      return display(parts, [
        `Try ${terms.length} case-sensitive pieces at each position. Fall back to a single Unicode code point when none fits.`,
        `Started with ${Array.from(query).length} code points. A longer match saves room in a model’s context window.`,
      ])
    },
  },
  {
    id: 'merges',
    extraName: 'Winter vocabulary',
    extraData:
      'snowmaking snowmaker\nsnowmaking machine\nsnowmaker making snow\nsnowmaking on the mountain\nsnowmelt and snowfall\nsnowmelt by morning',
    extraQuery: 'snowmakers in snowfall',
    extraValue: 24,
    name: 'Pair press',
    title: 'Train a tokenizer by joining pairs that keep showing up together.',
    lesson:
      'How does a word earn a place in a vocabulary? Try a small version of byte pair encoding that starts with Unicode characters instead of bytes.',
    dataLabel: 'Training text',
    data: [
      'powder snow',
      'snow day',
      'powder day',
      'snowboard boots',
      'snowboarding boots',
      'snowboard bindings',
      'snowboarding lessons',
      'snowboard shop',
      'snowboard lift',
      'fresh powder',
      'deep powder',
      'powder turns',
      'snow falling',
      'snowfall warning',
      'snowflakes falling',
      'snowbank',
      'fresh tracks',
      'first tracks',
      'first chair',
      'chairlift ride',
    ].join('\n'),
    samples: [
      'powder turns',
      'snowboards',
      'snowboarder',
      'snowboarders',
      'boarding',
      'snowboarding lessons',
      'chairlift tracks',
      'first snowfall',
      'a fresh snowbank',
      'boot bindings',
      'snowflake',
      'snowplow',
      'powerslide',
      'powderday',
      'powder-day',
      'powder day!',
      'Powder Day',
      'SNOW',
      'snow snow',
      'first light',
    ],
    queryLabel: 'Unseen phrase',
    query: 'powder snowboarding',
    knob: 'Merge budget',
    min: 0,
    max: 32,
    step: 1,
    value: 8,
    action: 'Learn pairs',
    challenge:
      'Turn the budget down to zero. Then add several copies of “powder” to the training text and watch which pairs win the first few slots.',
    run(data, query, value) {
      check(data, query)
      const { test, history } = pairs(data, query, value)
      return display(test, [
        'Count adjacent pairs within each word and join the most frequent repeated pair. Stop when none repeats or the budget runs out.',
        history.length
          ? `First joins: ${history.slice(0, 4).join(', ')}`
          : 'No joins yet. Add repeated words and allow at least one merge.',
        `Apply all ${history.length} learned joins to your test in exactly the same order.`,
      ])
    },
  },
  {
    id: 'markup',
    extraName: 'Tags with attributes',
    extraData:
      '<p class="sky">Sun</p>\n<p class="sky">Fog</p>\n<p class="sky">Clouds</p>\n<p class="lake">Water</p>\n<p class="lake">Reflection</p>',
    extraQuery: '<p class="sky">Moon</p><p class="new">Moon</p>',
    extraValue: 8,
    name: 'Tag shop',
    title: 'Teach a tokenizer to keep HTML tags together.',
    lesson:
      'An opening tag and a closing tag do different jobs. Give each common tag its own token and measure the change on a new snippet. The page treats your HTML as plain text.',
    dataLabel: 'HTML to learn from',
    data: [
      '<p>Morning</p>',
      '<p>Evening</p>',
      '<p>Mountains</p>',
      '<p>Blue hour</p>',
      '<p>Sunset</p>',
      '<p><em>West</em></p>',
      '<em>Light</em>',
      '<em>Focus</em>',
      '<em>Clouds</em>',
      '<em>Shadow</em>',
      '<h1>Colorado</h1>',
      '<h2>Denver</h2>',
      '<h2>Golden</h2>',
      '<strong>Look up</strong>',
      '<strong>Slow down</strong>',
      '<ul><li>Camera</li></ul>',
      '<ul><li>Tripod</li></ul>',
      '<figure><figcaption>Peak</figcaption></figure>',
      '<figure><figcaption>Snow</figcaption></figure>',
      '<code>ISO</code>',
    ].join('\n'),
    samples: [
      '<p>Snow</p>',
      '<p></p>',
      '<p class="note">Snow</p>',
      '<P>Snow</P>',
      '<em>Light</em>',
      '<strong>Lens</strong>',
      '<h1>Portfolio</h1>',
      '<h2>Portfolio</h2>',
      '<h3>Portfolio</h3>',
      '<ul><li>Bag</li></ul>',
      '<ol><li>Bag</li></ol>',
      '<p><strong>Snow</strong></p>',
      '<figure><figcaption>Lake</figcaption></figure>',
      '<figure>Photo</figure>',
      '<code>ISO 800</code>',
      '<p>🌄</p>',
      '<p>café</p>',
      '<p>雪</p>',
      '<br>',
      '<br />',
    ],
    queryLabel: 'HTML to encode',
    query: '<p><em>Blue hour</em></p>',
    knob: 'Slots for tags',
    min: 0,
    max: 24,
    step: 1,
    value: 2,
    action: 'Build tag vocabulary',
    challenge:
      'Move from two slots to four. Then add a class attribute to one opening tag. Does the exact match still work?',
    run(data, query, value) {
      check(data, query)
      const tags = data.match(/<\/?[a-zA-Z][^<>]*>/gu) ?? []
      if (!tags.length)
        throw Error('Include an HTML tag like <p> in the examples.')
      const counts = new Map<string, number>()
      for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
      const terms = [...counts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, value)
        .map(([tag]) => tag)
      const parts = encode(query, terms)
      return display(parts, [
        `Reserve slots for the most common literal tags: ${terms.join(' ') || 'none'}.`,
        `Exact matches saved ${Array.from(query).length - parts.length} tokens compared with splitting every character. This simple scanner skips nested angle brackets.`,
      ])
    },
  },
  {
    id: 'languages',
    extraName: 'Accents and scripts',
    extraData:
      'café au lait\ncafé noir\ncafé con leche\ncafe latte\ncoffee shop\ncoffee beans\nコーヒー豆\nコーヒー店',
    extraQuery: 'café\ncafe\ncafé\ncoffee\nコーヒー',
    extraValue: 22,
    name: 'Across scripts',
    title: 'Compare how many tokens different languages use for the same idea.',
    lesson:
      'A shared vocabulary has limited space. Give it examples in different scripts and see which lines fit into fewer tokens. Shorter encodings say nothing about translation quality.',
    dataLabel: 'Training text in any language',
    data: [
      'snow falls',
      'fresh snow',
      'deep snow',
      'snow at dawn',
      'a snow day',
      'nieve fresca',
      'nieve profunda',
      'día de nieve',
      '雪が降る',
      '深い雪',
      '눈이 내린다',
      '첫눈',
      'neige fraîche',
      'la neige tombe',
      'frischer Schnee',
      'tiefer Schnee',
      'neve fresca',
      'neve alta',
      'ثلج جديد',
      'تساقط الثلج',
    ].join('\n'),
    samples: [
      'snow\nnieve\nneige\nneve',
      'snow\n雪\n눈',
      'snow\nSchnee\nثلج',
      'fresh snow\nnieve fresca\nneige fraîche',
      'deep snow\nnieve profunda\n深い雪',
      'snow falls\n雪が降る\n눈이 내린다',
      'café\ncafé\ncafe',
      'día\ndia',
      'Snow\nsnow\nSNOW',
      '雪\nゆき\nyuki',
      '山\nmountain\nmontaña',
      'sun\nsol\nsoleil',
      'rain\nlluvia\n雨',
      'moon\nluna\n月',
      'water\nagua\n水',
      'light\nluz\n光',
      'hello\nhola\nこんにちは',
      'music\nmúsica\n音楽',
      'guitar\nguitarra\nギター',
      'camera\ncámara\nカメラ',
    ],
    queryLabel: 'Compare one phrase per line',
    query: 'snow\nnieve\n雪\n눈',
    knob: 'Shared merge budget',
    min: 0,
    max: 30,
    step: 1,
    value: 4,
    action: 'Compare lengths',
    challenge:
      'Replace the English examples with “nieve nieve nieve”. Keep the same budget. Which line gains space and which loses it?',
    run(data, query, value) {
      check(data, query)
      const lines = query
        .normalize('NFC')
        .split(/\r?\n/)
        .filter((t) => t.trim())
      if (lines.length > 8) throw Error('Compare up to eight lines at a time.')
      const { test, history } = pairs(
        data.normalize('NFC'),
        lines.join('\n'),
        value,
      )
      const groups: string[][] = [[]]
      for (const t of test) {
        if (t === '\n') groups.push([])
        else groups[groups.length - 1].push(t)
      }
      const peak = Math.max(...groups.map((g) => g.length))
      return {
        headline: `${history.length} shared joins`,
        detail: groups.map((g) => g.map(visible).join(' | ')).join(' - '),
        items: groups.map((g, i) => ({
          label: `${lines[i]} - ${g.length} tokens / ${new TextEncoder().encode(lines[i]).length} bytes`,
          score: g.length / peak,
        })),
        trace: [
          'Normalize equivalent spellings with Unicode NFC, then start with one token per code point.',
          'Learn repeated pairs across all training lines and replay them on each phrase.',
          'Compare token counts against the longest line in tokens. UTF-8 bytes measure storage separately.',
        ],
      }
    },
  },
  {
    id: 'dictionary',
    extraName: 'Two meanings of bass',
    extraData:
      'the bass swims in water\nthe trout swims in water\na bass has fins\na trout has fins\nmy bass sounds low\nmy guitar sounds low',
    extraQuery: 'bass',
    extraValue: 2,
    name: 'Word neighbors',
    title: 'Invent a term and teach a model what it means through context.',
    lesson:
      'I made up “glim” for this exercise. Can you tell what it means from the words around it? Train a small embedding table by counting neighbors in each line.',
    dataLabel: 'Examples, one per line',
    data: [
      'the glim takes photos',
      'the camera takes photos',
      'my glim has a lens',
      'my camera has a lens',
      'my guitar has strings',
      'my bass has strings',
      'the guitar sounds good',
      'the bass sounds good',
      'the lens catches light',
      'the mirror catches light',
      'red wine tastes bright',
      'red juice tastes bright',
      'the wine smells sweet',
      'the juice smells sweet',
      'the snow covers trails',
      'the ice covers trails',
      'fresh snow feels cold',
      'fresh ice feels cold',
      'the board rides powder',
      'the sled rides powder',
      'wax the board today',
      'wax the sled today',
    ].join('\n'),
    samples: [
      'glim',
      'camera',
      'photos',
      'guitar',
      'bass',
      'strings',
      'lens',
      'mirror',
      'light',
      'wine',
      'juice',
      'snow',
      'ice',
      'board',
      'sled',
      'powder',
      'trails',
      'fresh',
      'red',
      'wax',
    ],
    queryLabel: 'One word to look up',
    query: 'glim',
    knob: 'Words on either side',
    min: 1,
    max: 5,
    step: 1,
    value: 2,
    action: 'Train word vectors',
    challenge:
      'Change both sentences about glim to describe a guitar. Leave the camera examples alone. Which word moves closest now?',
    run(data, query, value) {
      check(data, query)
      const words = tokenize(query)
      if (words.length !== 1)
        throw Error('Look up a single word from the examples.')
      const term = words[0]
      const vectors = new Map<string, Map<string, number>>()
      for (const line of data.split('\n')) {
        const row = tokenize(line)
        row.forEach((word, i) => {
          const vector = vectors.get(word) ?? new Map<string, number>()
          vectors.set(word, vector)
          for (
            let j = Math.max(0, i - value);
            j <= Math.min(row.length - 1, i + value);
            j++
          ) {
            if (j !== i) vector.set(row[j], (vector.get(row[j]) ?? 0) + 1)
          }
        })
      }
      const vector = vectors.get(term)
      if (!vector?.size)
        throw Error('Put the lookup word in a sentence with other words.')
      const norm = (v: Map<string, number>) =>
        Math.sqrt([...v.values()].reduce((n, x) => n + x * x, 0))
      const length = norm(vector)
      const items = [...vectors]
        .filter(([w, v]) => w !== term && v.size)
        .map(([label, v]) => {
          let dot = 0
          for (const [key, count] of v) dot += count * (vector.get(key) ?? 0)
          return { label, score: Math.min(1, dot / (length * norm(v))) }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
      if (!items.length)
        throw Error('Add a comparison sentence with a different word.')
      return {
        headline:
          items[0].score > 0
            ? `${term} ≈ ${items[0].label}`
            : 'No shared neighbors',
        detail: `Context for ${term}: ${[...vector]
          .slice(0, 10)
          .map(([w, n]) => `${w} × ${n}`)
          .join(', ')}`,
        trace: [
          `Build one vector for each of ${vectors.size} distinct tokens. Count nearby tokens without crossing lines.`,
          'Compare vector directions with cosine similarity. A score of 1 means identical proportions.',
          'Common words can create accidental matches. Check the examples before treating a neighbor as a synonym.',
        ],
        items,
      }
    },
  },
  {
    id: 'sampling',
    extraName: 'A new season',
    extraData:
      'the rain falls\nthe rain fades\nthe river rises\nthe river shines\nthe rain stops\nthe stars shine',
    extraQuery: 'the rain',
    extraValue: 0.8,
    name: 'Word roulette',
    title:
      'Train a tiny language model and sample a fresh line at different temperatures.',
    lesson:
      'A language model gives possible next words different scores. Temperature changes the odds before each draw. All rows form one continuous sequence, so moving a line changes what comes next.',
    dataLabel: 'Training text, 8 to 240 tokens across all lines',
    data: [
      'the snow falls',
      'the snow melts',
      'the snow shines',
      'the sun rises',
      'the sun sets',
      'the moon rises',
      'the moon shines',
      'the wind blows',
      'the wind fades',
      'the light fades',
      'the light shifts',
      'the clouds part',
      'the clouds drift',
      'the shadows drift',
      'the shadows move',
      'the trees move',
      'the trees shine',
      'the lights shine',
      'the lights fade',
      'the stars fade',
    ].join('\n'),
    samples: [
      'the snow',
      'the sun',
      'the moon',
      'the wind',
      'the light',
      'the clouds',
      'the shadows',
      'the trees',
      'the lights',
      'the stars',
      'snow falls',
      'snow melts',
      'sun rises',
      'sun sets',
      'moon shines',
      'wind blows',
      'light shifts',
      'clouds drift',
      'shadows move',
      'lights fade',
    ],
    queryLabel: 'Opening words from your text',
    query: 'the',
    knob: 'Temperature',
    min: 0.25,
    max: 2,
    step: 0.05,
    value: 1,
    action: 'Train & write',
    challenge:
      'Run twice at 0.25 and twice at 2. Watch the first word’s odds. Edit a line to include “guitar” and give it a chance to appear.',
    run(data, query, value) {
      check(data, query)
      const model = fitTokens(data)
      const start = tokenize(query)
      if (start.length > 6) throw Error('Start with six words or fewer.')
      const text = [...start]
      const first = model.predict(query, value)
      for (let i = 0; i < 10; i++) {
        const { chances } =
          i === 0 ? first : model.predict(text.slice(-6).join(' '), value)
        let draw = Math.random()
        let next = 0
        while (next < chances.length - 1 && draw >= chances[next]) {
          draw -= chances[next]
          next++
        }
        text.push(model.words[next])
      }
      return {
        headline: `10 draws - ${model.words.length} possible tokens`,
        detail: text.join(' '),
        items: model.words
          .map((label, i) => ({ label, score: first.chances[i] }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 8),
        trace: [
          `Fit a single attention head for 80 passes. Training loss went from ${model.initial.toFixed(2)} to ${model.loss.toFixed(2)}.`,
          'Divide next-token scores by temperature and turn them into probabilities. The bars show up to eight candidates on the first draw.',
          `Sample one token, append it and predict again using up to six recent tokens. The first draw was “${text[start.length]}”.`,
        ],
      }
    },
  },
]
