export type Direction = 'up' | 'down' | 'left' | 'right'
export const width = 15,
  height = 11
export function newGame() {
  return {
    trail: [80, 79, 78],
    food: 85,
    direction: 'right' as Direction,
    over: false,
  }
}
export function advance(state: ReturnType<typeof newGame>, turn: Direction) {
  if (state.over) return state
  const opposite = { left: 'right', right: 'left', up: 'down', down: 'up' }
  const direction = turn === opposite[state.direction] ? state.direction : turn
  const head = state.trail[0]
  const x =
    ((head % width) +
      width +
      Number(direction === 'right') -
      Number(direction === 'left')) %
    width
  const y =
    (Math.floor(head / width) +
      height +
      Number(direction === 'down') -
      Number(direction === 'up')) %
    height
  const next = y * width + x
  const trail = state.trail.slice()
  let food = state.food
  if (next !== food) trail.pop()
  if (trail.includes(next)) return { ...state, over: true }
  trail.unshift(next)
  if (next === food) {
    const free = Array.from({ length: width * height }, (_, i) => i).filter(
      (i) => !trail.includes(i),
    )
    food = free[Math.floor(Math.random() * free.length)] ?? -1
  }
  return { trail, food, direction, over: food === -1 }
}
