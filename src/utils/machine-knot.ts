type Vec = [number, number, number]
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = (v: Vec): Vec => {
  const n = Math.hypot(...v) || 1
  return [v[0] / n, v[1] / n, v[2] / n]
}
const center = (t: number): Vec => {
  const r = 2 + 0.72 * Math.cos(3 * t)
  return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.72 * Math.sin(3 * t)]
}
const segments = 84
const sides = 7

/** Project a shaded trefoil tube into the illustration's coordinate system. */
export function knotFaces(angle = 0) {
  const rotate = ([x, y, z]: Vec): Vec => {
    const a = 0.55 + angle
    const rx = x * Math.cos(a) + z * Math.sin(a)
    const rz = -x * Math.sin(a) + z * Math.cos(a)
    const b = 0.72
    return [
      rx,
      y * Math.cos(b) - rz * Math.sin(b),
      y * Math.sin(b) + rz * Math.cos(b),
    ]
  }
  const rings: Vec[][] = []
  for (let i = 0; i < segments; i++) {
    const t = (i * Math.PI * 2) / segments
    const c = center(t)
    const tangent = unit(sub(center(t + 0.001), center(t - 0.001)))
    const normal = unit(cross(tangent, [0, 0, 1]))
    const binormal = unit(cross(tangent, normal))
    rings.push(
      Array.from({ length: sides }, (_, j) => {
        const u = (j * Math.PI * 2) / sides
        return rotate(
          c.map(
            (v, k) =>
              v + 0.25 * (normal[k] * Math.cos(u) + binormal[k] * Math.sin(u)),
          ) as Vec,
        )
      }),
    )
  }
  const project = ([x, y, z]: Vec) => {
    const p = 8 / (8 - z)
    return [293 + x * 27 * p, 92 - y * 27 * p]
  }
  const faces: { id: number; depth: number; points: string; fill: string }[] =
    []
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const vertices = [
        rings[i][j],
        rings[(i + 1) % segments][j],
        rings[(i + 1) % segments][(j + 1) % sides],
        rings[i][(j + 1) % sides],
      ]
      const normal = unit(
        cross(sub(vertices[1], vertices[0]), sub(vertices[3], vertices[0])),
      )
      const light = Math.max(
        0.16,
        Math.min(
          1,
          0.52 +
            0.42 * (normal[0] * -0.35 + normal[1] * 0.65 + normal[2] * 0.65),
        ),
      )
      const color = j === 1 ? [231, 167, 77] : [84, 153, 139]
      const fill = `rgb(${color.map((v) => Math.round(v * (0.48 + 0.6 * light))).join(',')})`
      faces.push({
        id: i * sides + j,
        depth: vertices.reduce((s, v) => s + v[2], 0) / 4,
        points: vertices
          .map((v) =>
            project(v)
              .map((n) => n.toFixed(1))
              .join(','),
          )
          .join(' '),
        fill,
      })
    }
  return faces.sort((a, b) => a.depth - b.depth)
}
