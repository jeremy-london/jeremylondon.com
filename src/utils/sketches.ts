export function linePath(turns: number) {
  return Array.from({ length: 161 }, (_, i) => {
    const t = i / 160
    return [
      Math.round(170 + (70 + 50 * t) * Math.sin(t * turns * Math.PI)),
      Math.round(14 + t * 212),
    ]
  })
}
export function fret(index: number) {
  const length = 2 ** (-index / 12)
  return { length, hz: 82.41 / length }
}
export const neighbors = [
  { x: 177, y: 107, board: true },
  { x: 142, y: 124, board: false },
  { x: 206, y: 143, board: false },
  { x: 124, y: 86, board: true },
  { x: 191, y: 191, board: false },
  { x: 77, y: 97, board: true },
  { x: 250, y: 59, board: true },
]
  .map((p) => ({ ...p, r: Math.hypot(170 - p.x, 120 - p.y) }))
  .sort((a, b) => a.r - b.r)

export function vote(k: number) {
  return neighbors.slice(0, k).filter((p) => p.board).length > k / 2
    ? 'Board'
    : 'Camera'
}
