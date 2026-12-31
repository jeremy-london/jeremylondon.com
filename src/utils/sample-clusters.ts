// Each label gets several centers so two distinct views can share a label.
function squared(a: number[], b: number[]) {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2
  return sum
}

export function duplicateClass(groups: number[][][], sample: number[]) {
  return groups.findIndex((group) =>
    group.some((row) => row.every((v, i) => v === sample[i])),
  )
}

function nearest(centers: number[][], sample: number[]) {
  let distance = Infinity,
    index = 0
  for (let i = 0; i < centers.length; i++) {
    const d = squared(centers[i], sample)
    if (d < distance) {
      distance = d
      index = i
    }
  }
  return { distance, index }
}

// Deterministic farthest-first seeds, then bounded Lloyd iterations.
function cluster(rows: number[][]) {
  const centers = [rows[0].slice()]
  const limit = Math.min(4, Math.floor(Math.sqrt(rows.length)))
  while (centers.length < limit) {
    let max = 0,
      best = 0
    rows.forEach((row, i) => {
      const d = nearest(centers, row).distance
      if (d > max) {
        max = d
        best = i
      }
    })
    if (max === 0) break
    centers.push(rows[best].slice())
  }
  const assignments = rows.map(() => -1)
  for (let pass = 0; pass < 6; pass++) {
    const sums = centers.map((row) => row.map(() => 0))
    const sizes = centers.map(() => 0)
    let changed = false
    rows.forEach((row, i) => {
      const { index } = nearest(centers, row)
      if (assignments[i] !== index) changed = true
      assignments[i] = index
      sizes[index]++
      for (let k = 0; k < row.length; k++) sums[index][k] += row[k]
    })
    if (!changed) break
    centers.forEach((center, i) => {
      if (sizes[i])
        for (let k = 0; k < center.length; k++)
          center[k] = sums[i][k] / sizes[i]
    })
  }
  return centers
}

export function fitClusters(groups: number[][][]) {
  return groups.map(cluster)
}

export function rankClusters(model: number[][][], sample: number[]) {
  return model
    .map((centers, index) => ({
      index,
      distance: nearest(centers, sample).distance,
    }))
    .sort((a, b) => a.distance - b.distance)
}

// Hold out the same number per label. Only evaluate the temporary model here.
export function checkClusters(groups: number[][][]) {
  const count = Math.floor(Math.min(...groups.map((group) => group.length)) / 5)
  if (!count) return null
  const model = fitClusters(groups.map((group) => group.slice(0, -count)))
  const misses = groups.map(
    (group, index) =>
      group.slice(-count).filter((sample) => {
        const [first, second] = rankClusters(model, sample)
        return first.index !== index || first.distance === second.distance
      }).length,
  )
  const total = count * groups.length
  return { total, correct: total - misses.reduce((a, b) => a + b, 0), misses }
}

export function validationSummary(groups: number[][][], labels: string[]) {
  const result = checkClusters(groups)
  if (!result) return 'Collect five per label for a held-out check.'
  const weak = result.misses.indexOf(Math.max(...result.misses))
  const tip =
    result.correct === result.total
      ? 'Try a new setting.'
      : `Add more variety to ${labels[weak]}.`
  return `Held-out check - ${result.correct}/${result.total} correct on the last ${result.total / groups.length} per label. ${tip} Final model uses all examples.`
}
