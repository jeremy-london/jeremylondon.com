function cosine(a: Float32Array, b: Float32Array) {
  return Math.max(
    -1,
    Math.min(
      1,
      a.reduce((sum, v, i) => sum + v * b[i], 0),
    ),
  )
}
export function neighborhood(
  lines: string[],
  query: string,
  embed: (s: string) => Float32Array,
  threshold: number,
) {
  const target = embed(query)
  const ranked = lines
    .map((text) => {
      const vector = embed(text)
      return { text, vector, score: cosine(target, vector) }
    })
    .sort((a, b) => b.score - a.score)
  const kept: number[] = []
  return ranked.map(({ text, vector, score }, i) => {
    const match = kept.find(
      (j) => cosine(vector, ranked[j].vector) >= threshold,
    )
    if (match === undefined) kept.push(i)
    return { text, score, duplicate: match === undefined ? null : match + 1 }
  })
}

// Fit mean-pooled word vectors to a frozen teacher using squared error.
export function distill(lines: string[], embed: (s: string) => Float32Array) {
  const rows = lines.map((line) => ({
    tokens: line.toLowerCase().match(/[a-z0-9]+/g) ?? [],
    target: embed(line),
  }))
  const test = rows.pop()
  if (!test || !rows.length || rows.some((row) => !row.tokens.length))
    throw Error('Add English words to every line.')
  const table = new Map<string, Float32Array>()
  for (const row of rows)
    for (const token of row.tokens)
      if (!table.has(token))
        table.set(token, new Float32Array(row.target.length))
  const dimensions = test.target.length
  function pool(tokens: string[]) {
    const result = new Float32Array(dimensions)
    for (const token of tokens) {
      const v = table.get(token)
      if (v)
        for (let d = 0; d < v.length; d++) result[d] += v[d] / tokens.length
    }
    return result
  }
  const loss = Array.from({ length: 25 }, () => {
    let sum = 0
    for (const { tokens, target } of rows) {
      const error = pool(tokens).map((x, i) => x - target[i])
      sum += error.reduce((total, v) => total + v * v, 0)
      for (const token of tokens) {
        const v = table.get(token)
        if (!v) throw Error('Training token missing')
        for (let i = 0; i < v.length; i++)
          v[i] -= (0.7 * error[i]) / tokens.length
      }
    }
    return sum / rows.length
  })
  const held = pool(test.tokens)
  const norm = Math.hypot(...held)
  return {
    loss,
    words: table.size,
    similarity: norm
      ? cosine(
          held.map((v) => v / norm),
          test.target,
        )
      : null,
  }
}
