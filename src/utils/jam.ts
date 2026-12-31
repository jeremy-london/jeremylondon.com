// A minor pentatonic. Each groove has one bar of sixteenth-note positions.
export const scale = [57, 60, 62, 64, 67, 69]
export const grooves = [
  {
    name: 'Garage',
    bpm: 108,
    kick: [0, 6, 8, 11],
    bass: [0, 3, 6, 8, 12],
    shift: 7,
  },
  {
    name: 'Pocket',
    bpm: 92,
    kick: [0, 3, 7, 10, 14],
    bass: [0, 3, 7, 10, 14],
    shift: 12,
  },
  { name: 'Sunset', bpm: 76, kick: [0, 8, 10], bass: [0, 6, 8], shift: 10 },
]
export function quantize(elapsed: number, step: number) {
  return Math.round(Math.max(0, elapsed) / step) % 16
}
export function arrange(
  groove: (typeof grooves)[number],
  i: number,
  hits: number,
) {
  const full = hits >= 4
  return {
    kick: groove.kick.includes(i) || (full && i === 15),
    snare: i === 4 || i === 12,
    hat: i % 2 === 0 || (full && i >= 11),
    bass: groove.bass.includes(i)
      ? i === 0 || i === 8
        ? 33
        : 33 + groove.shift
      : full && i === 15
        ? 40
        : null,
  }
}
