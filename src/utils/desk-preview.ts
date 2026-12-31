type Point = { x: number; y: number; visibility?: number }
export class DeskPreview {
  private reference: number | null = null
  private lastSeen = -Infinity
  private offset: number | null = null
  private since: number | null = null
  reset() {
    this.reference = this.offset = this.since = null
    this.lastSeen = -Infinity
  }
  observe(pose: Point[] | null, now: number) {
    this.offset = null
    const points = pose && [pose[0], pose[11], pose[12]]
    if (
      !points ||
      points.some(
        (p) =>
          !p ||
          (p.visibility ?? 1) < 0.65 ||
          p.x < 0 ||
          p.x > 1 ||
          p.y < 0 ||
          p.y > 1,
      )
    ) {
      this.since = null
      return
    }
    const [nose, left, right] = points
    const span = Math.abs(left.x - right.x)
    if (span < 0.08) {
      this.since = null
      return
    }
    this.offset = ((left.y + right.y) / 2 - nose.y) / span
    if (now - this.lastSeen > 500) this.since = null
    this.lastSeen = now
    if (
      this.reference !== null &&
      Math.abs(this.offset - this.reference) > 0.18
    )
      this.since ??= now
    else this.since = null
  }
  ready(now: number) {
    return this.offset !== null && now - this.lastSeen < 500
  }
  calibrate(now: number) {
    if (!this.ready(now)) return false
    this.reference = this.offset
    this.since = null
    return true
  }
  state(now: number) {
    if (this.reference === null) return 'idle'
    if (now - this.lastSeen >= 3000) return 'away'
    if (this.since !== null && this.lastSeen - this.since >= 1000)
      return 'shifted'
    return 'present'
  }
}
