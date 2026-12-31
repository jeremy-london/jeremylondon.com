type Sample = [number, number]
function generator(seed = 39) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
function normal(rand: () => number): Sample {
  const n = Math.round(25 + 42 * rand())
  return [n, Math.round(n * 0.15 + 6 * rand())]
}
const draw = generator(607)
export const batch = Array.from(
  { length: 32 },
  (_, i): Sample =>
    i === 5
      ? [180, 12]
      : i === 17
        ? [41, 52]
        : i === 24
          ? [87, 16]
          : normal(draw),
)
function remainder(size: number) {
  let h = 0
  for (let i = 1; i < size; i++) h += 1 / i
  return 2 * (h - (size - 1) / size)
}
export function forest(count: number) {
  const rand = generator()
  const data = Array.from({ length: 128 }, () => normal(rand))
  function grow(rows: Sample[], depth: number): (x: Sample) => number {
    const axis = rand() < 0.5 ? 0 : 1
    const column = rows.map((x) => x[axis])
    const lo = Math.min(...column),
      hi = Math.max(...column)
    if (depth >= 7 || rows.length === 1 || lo === hi) {
      const path = depth + remainder(rows.length)
      return () => path
    }
    const cut = lo + (hi - lo) * rand()
    const left = grow(
      rows.filter((x) => x[axis] < cut),
      depth + 1,
    )
    const right = grow(
      rows.filter((x) => x[axis] >= cut),
      depth + 1,
    )
    return (x) => (x[axis] < cut ? left(x) : right(x))
  }
  const trees = Array.from({ length: count }, () => grow(data, 0))
  return (x: Sample) =>
    2 ** (-trees.reduce((s, t) => s + t(x), 0) / count / remainder(data.length))
}
export const urls = [
  ['https://prints.invalid/gallery', 0],
  ['https://urgent-prize-98.invalid/claim', 1],
  ['https://boots.invalid/size-44', 0],
  ['https://post.invalid/gift', 1],
  ['https://photo-fair-2027.invalid/entry', 0],
  ['https://mail-47.invalid/urgent', 1],
] as const
// Bernoulli naive Bayes, with one pseudocount per outcome.
const examples = [
  ['https://lodge.invalid/hours', 0],
  ['https://notes.invalid/issue-1', 0],
  ['https://stage.invalid/live', 0],
  ['https://film.invalid/prints', 0],
  ['https://urgent-12.invalid/prize', 1],
  ['https://claim-now.invalid/gift', 1],
  ['https://gift-91.invalid/claim', 1],
  ['https://bonus-54.invalid/urgent', 1],
] as const
export function flags(s: string) {
  return [s.includes('-'), /\d/.test(s), /urgent|prize|claim/.test(s)]
}
export function urlScore(text: string) {
  const chance = [0, 1].map((label) => {
    const rows = examples.filter((row) => row[1] === label)
    return flags(text).reduce(
      (p, f, i) =>
        (p * (1 + rows.filter(([s]) => flags(s)[i] === f).length)) /
        (rows.length + 2),
      1,
    )
  })
  return chance[1] / (chance[0] + chance[1])
}
