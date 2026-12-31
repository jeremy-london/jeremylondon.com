export function tokenize(text: string) {
  return text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? []
}
function softmax(row: number[]) {
  const peak = Math.max(...row)
  const scores = row.map((x) => Math.exp(x - peak))
  const total = scores.reduce((a, b) => a + b)
  return scores.map((x) => x / total)
}

export function fitTokens(text: string) {
  const tokens = tokenize(text)
  const words = [...new Set(tokens)]
  if (words.some((word) => word.length > 64))
    throw new Error('Keep individual tokens under 65 characters.')
  if (
    tokens.length < 8 ||
    tokens.length > 240 ||
    words.length < 2 ||
    words.length > 64
  )
    throw new Error('Use 8–240 tokens with 2–64 different tokens.')
  const ids = tokens.map((x) => words.indexOf(x))
  const matrix = () => words.map(() => words.map(() => 0))
  const scores = matrix(),
    values = matrix()
  // One-hot queries and keys with a learned bilinear score and fixed recency bias.
  function forward(context: number[], temp: number) {
    const query = context[context.length - 1]
    const attention = softmax(context.map((k, i) => scores[query][k] + 0.8 * i))
    const logits = words.map((_, j) =>
      context.reduce((sum, k, i) => sum + attention[i] * values[k][j], 0),
    )
    return {
      query,
      attention,
      logits,
      chances: softmax(logits.map((x) => x / temp)),
    }
  }
  const examples = ids.slice(1).map((target, i) => ({
    target,
    context: ids.slice(Math.max(0, i - 5), i + 1),
  }))
  const loss = () =>
    examples.reduce(
      (sum, { context, target }) =>
        sum - Math.log(forward(context, 1).chances[target]),
      0,
    ) / examples.length
  const initial = loss()
  for (let epoch = 0; epoch < 80; epoch++) {
    const rate = 0.8 / (1 + epoch / 40)
    for (const { context, target } of examples) {
      const { query, attention, logits, chances } = forward(context, 1)
      // Differentiate both tables before updating repeated keys.
      const error = chances.map((p, j) => p - Number(j === target))
      const gradient = context.map(
        (k, i) =>
          attention[i] *
          error.reduce((s, e, j) => s + e * (values[k][j] - logits[j]), 0),
      )
      context.forEach((k, i) => {
        scores[query][k] -= rate * gradient[i]
        for (let j = 0; j < words.length; j++)
          values[k][j] -= rate * attention[i] * error[j]
      })
    }
  }
  return {
    words,
    initial,
    loss: loss(),
    predict(prompt: string, temp: number) {
      const recent = tokenize(prompt).slice(-6)
      if (!recent.length || !(temp >= 0.25 && temp <= 2))
        throw new Error(
          'Enter a prompt and set temperature between 0.25 and 2.',
        )
      const indices = recent.map((token) => {
        const id = words.indexOf(token)
        if (id < 0)
          throw new Error(
            'Unknown token “' +
              token +
              '”. Choose words from the training text.',
          )
        return id
      })
      // Replay each prefix of the visible window with the same causal head.
      const rows = indices.map((_, i) => forward(indices.slice(0, i + 1), temp))
      return { recent, rows, ...rows[rows.length - 1] }
    },
  }
}
