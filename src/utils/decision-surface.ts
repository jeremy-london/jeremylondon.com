/** A small radial basis response, used only for the interactive illustration. */
export function surfaceResponse(x: number, y: number): number {
  const primary =
    0.86 * Math.exp(-((x - 0.68) ** 2 / 0.045 + (y - 0.55) ** 2 / 0.065))
  const secondary =
    0.48 * Math.exp(-((x - 0.22) ** 2 / 0.035 + (y - 0.28) ** 2 / 0.045))
  return primary + secondary
}

export function projectSurface(x: number, y: number, z: number) {
  return { x: 270 + (x - y) * 188, y: 168 + (x + y) * 78 - z * 118 }
}
