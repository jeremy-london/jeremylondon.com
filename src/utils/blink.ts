// Greedy WordPiece with Blink's uncased English BERT normalization.
export function encoder(vocabulary: string, file: Uint8Array) {
  const table = new Map(
    vocabulary
      .trimEnd()
      .split('\n')
      .map((word, i) => [word, i]),
  )
  const headerSize = new DataView(file.buffer, file.byteOffset).getUint32(
    0,
    true,
  )
  const offset = 8 + headerSize
  const header = JSON.parse(
    new TextDecoder().decode(file.subarray(8, offset)),
  ).embeddings
  const [count, dimensions] = header.shape as [number, number]
  if (
    table.size !== count ||
    header.dtype !== 'I8' ||
    !['30000,256', '29528,64'].includes(header.shape.join(',')) ||
    header.data_offsets[0] !== 0 ||
    file.length - offset !== count * dimensions
  )
    throw Error('Invalid embedding table')
  const weights = new Int8Array(
    file.buffer,
    file.byteOffset + offset,
    file.length - offset,
  )
  return (message: string) => {
    const vec = new Float32Array(dimensions)
    const normalized = message
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Mn}/gu, '')
      .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    const words = normalized.match(/[a-z0-9]+|[^\sa-z0-9]/gu) ?? []
    for (const word of words) {
      if (word.length > 100) continue
      const pieces: number[] = []
      let start = 0
      while (start < word.length) {
        let end = word.length
        while (end > start) {
          const id = table.get((start ? '##' : '') + word.slice(start, end))
          if (id !== undefined) {
            pieces.push(id)
            break
          }
          end--
        }
        if (end === start) break
        start = end
      }
      if (start !== word.length) continue
      for (const id of pieces) {
        for (let j = 0; j < dimensions; j++)
          vec[j] += weights[id * dimensions + j]
      }
    }
    // L2 normalization cancels the common mean-pooling divisor.
    const norm = Math.hypot(...vec)
    if (!norm) throw Error('Use English words in each example.')
    return vec.map((x) => x / norm)
  }
}

export function splitExamples(groups: string[]) {
  const seen = new Set<string>()
  return groups.map((value) => {
    const rows = value
      .split('\n')
      .map((line) => line.trim().replace(/\s+/g, ' '))
      .filter(Boolean)
    if (rows.length < 3 || rows.length > 100)
      throw Error('Use 3 to 100 lines per group.')
    for (const row of rows) {
      const key = row.toLowerCase()
      if (row.length > 240)
        throw Error('Keep each message under 241 characters.')
      if (seen.has(key))
        throw Error(
          'Remove repeated lines, including duplicates across groups.',
        )
      seen.add(key)
    }
    return rows
  })
}

type Head = { scale: Float64Array; weights: Float64Array; bias: number }
export function score(model: Head, x: Float32Array) {
  const dimensions = model.weights.length
  if (x.length !== dimensions)
    throw Error('Choose the matching embedding model.')
  let z = model.bias
  for (let i = 0; i < dimensions; i++)
    z += model.weights[i] * x[i] * model.scale[i]
  return 1 / (1 + Math.exp(-z))
}

// Balanced binary logistic regression with L2 weight decay.
export function trainHead(groups: Float32Array[][], adapt = false) {
  const dimensions = groups[0][0].length
  // A trainable diagonal adapter rescales the fixed embedding dimensions.
  const scale = new Float64Array(dimensions).fill(1)
  const model = { scale, weights: new Float64Array(dimensions), bias: 0 }
  const gradient = new Float64Array(dimensions)
  for (let epoch = 0; epoch < 100; epoch++) {
    gradient.fill(0)
    let bias = 0
    groups.forEach((examples, label) => {
      for (const x of examples) {
        const residual = (score(model, x) - label) / (2 * examples.length)
        bias += residual
        for (let i = 0; i < dimensions; i++) gradient[i] += residual * x[i]
      }
    })
    for (let i = 0; i < dimensions; i++) {
      const weight = model.weights[i]
      model.weights[i] -= 2 * (gradient[i] * scale[i] + 0.006 * weight)
      if (adapt) scale[i] -= 2 * (gradient[i] * weight + 0.006 * (scale[i] - 1))
    }
    model.bias -= 2 * bias
  }
  return model
}
