// Frozen snapshot of 157 first-parent commits from the design worktree.
// git log --first-parent --no-renames --numstat --format=format:@
// Read oldest first, counting only paths with numeric adds/deletes.
// For each commit except the newest, intersect those paths with the next
// commit's numeric paths. Then omit empty inputs and discard the paths.
type Summary = [files: number, added: number, removed: number, retouched: 0 | 1]
type Candidate = [number, number, number] | Summary
const snapshot: Summary[] = [
  [48, 7257, 0, 1],
  [14, 12, 17, 0],
  [1, 1, 0, 0],
  [2, 168, 0, 0],
  [3, 25, 1, 1],
  [4, 32, 2, 1],
  [2, 14, 22, 1],
  [15, 301, 28, 1],
  [14, 43, 40, 0],
  [3, 219, 66, 0],
  [2, 33, 18, 0],
  [1, 41, 28, 0],
  [5, 0, 116, 0],
  [1, 2, 2, 0],
  [1, 1, 1, 0],
  [2, 96, 0, 0],
  [1, 30, 4, 0],
  [1, 6, 8, 0],
  [2, 2, 2, 1],
  [1, 1, 1, 0],
  [1, 24, 4, 0],
  [2, 2, 2, 0],
  [4, 216, 49, 0],
  [2, 17, 0, 0],
  [1, 1, 1, 0],
  [1, 1, 1, 0],
  [1, 4, 4, 1],
  [1, 1, 1, 0],
  [1, 0, 1, 0],
  [1, 1, 1, 0],
  [2, 2, 2, 0],
  [2, 6, 2, 0],
  [1, 1, 1, 0],
  [1, 3, 1, 0],
  [1, 1, 1, 0],
  [1, 3, 1, 0],
  [1, 3, 1, 0],
  [1, 1, 1, 0],
  [1, 2, 2, 1],
  [11, 1749, 47, 1],
  [1, 0, 2, 0],
  [1, 0, 1, 0],
  [1, 1, 1, 0],
  [2, 295, 0, 1],
  [1, 21, 15, 0],
  [2, 7, 4, 0],
  [2, 82, 25, 0],
  [2, 32, 6, 0],
  [5, 9, 8, 0],
  [1, 1, 1, 0],
  [1, 1, 1, 0],
  [2, 423, 0, 0],
  [1, 1, 0, 0],
  [1, 2, 2, 0],
  [1, 1, 1, 0],
  [1, 30, 27, 0],
  [2, 358, 1, 0],
  [1, 77, 0, 0],
  [1, 1, 1, 0],
  [1, 22, 20, 0],
  [1, 1, 0, 0],
  [1, 2, 2, 0],
  [1, 1, 1, 0],
  [1, 8, 8, 1],
  [2, 2, 2, 1],
  [1, 1, 1, 0],
  [1, 21, 9, 0],
  [5, 77, 33, 0],
  [2, 263, 191, 0],
  [1, 5, 1, 0],
  [1, 3, 3, 1],
  [1, 34, 29, 1],
  [1, 1, 1, 1],
  [1, 2, 2, 1],
  [1, 6, 2, 1],
  [1, 1, 0, 0],
  [1, 45, 13, 0],
  [1, 4, 4, 0],
  [1, 1, 28, 0],
  [1, 1, 1, 0],
  [2, 2, 2, 0],
  [2, 685, 0, 0],
  [1, 1, 1, 0],
  [5, 8, 5, 0],
  [5, 1053, 187, 0],
  [1, 1, 7, 0],
  [7, 16, 13, 1],
  [1, 6, 10, 1],
  [4, 16, 8, 1],
  [1, 1, 10, 1],
  [1, 2, 0, 0],
  [2, 103, 12, 0],
  [1, 1, 1, 0],
  [9, 523, 14, 1],
  [1, 2, 2, 0],
  [1, 1, 1, 1],
  [74, 9405, 8323, 1],
  [27, 890, 1172, 0],
  [3, 135, 211, 1],
  [8, 1553, 2110, 1],
  [1, 1, 1, 1],
  [378, 86470, 3341, 1],
  [2, 16, 264, 1],
  [5, 23, 10, 1],
  [1, 0, 2, 0],
  [1, 1, 2, 1],
  [1, 21, 4, 1],
  [1, 1, 1, 1],
  [2, 2, 2, 1],
  [1, 6, 22, 0],
  [3, 9, 8, 1],
  [8, 9, 7, 1],
  [163, 21988, 111, 0],
  [1, 0, 1, 0],
  [1, 16, 1, 0],
  [4, 4, 4, 0],
  [5, 387, 29, 1],
  [8, 103, 13, 1],
  [1, 3, 2, 0],
  [142, 1729, 6966, 1],
  [142, 14323, 1435, 1],
  [145, 17357, 10832, 1],
  [135, 3776, 12455, 1],
  [21, 804, 3030, 0],
  [3, 7, 8, 1],
  [1, 63, 1, 0],
  [2, 180, 0, 0],
  [1, 2, 10, 0],
  [2, 3, 1, 0],
  [150, 4765, 9978, 1],
  [1, 5, 5, 0],
  [3, 34, 42, 1],
  [4, 1284, 1394, 0],
  [1, 0, 0, 0],
  [6, 24, 21, 0],
  [4, 106, 0, 0],
  [3, 219, 0, 0],
  [1, 118, 0, 0],
  [3, 5, 5, 0],
  [4, 104, 0, 0],
  [7, 1436, 1610, 0],
  [16, 926, 1211, 1],
  [27, 38597, 184, 1],
  [11, 489, 437, 1],
  [25, 1606, 82, 1],
  [18, 1208, 53, 0],
  [23, 31634, 109, 1],
  [27, 1204, 305, 1],
  [19, 30448, 71, 0],
]
// Leave one example between sets so a label never looks into the audit period.
export const training = snapshot.slice(0, -33)
export const holdout = snapshot.slice(-32)
function distance(x: Candidate, y: Summary) {
  let d = 0
  for (let i = 0; i < 3; i++) d += (Math.log1p(x[i]) - Math.log1p(y[i])) ** 2
  return d
}
// Match edits of similar size with opposing outcomes. Never use holdout labels.
function opposingPairs() {
  const pairs = training.flatMap((a) =>
    a[3]
      ? []
      : training.filter((b) => b[3]).map((b) => ({ a, b, d: distance(a, b) })),
  )
  const picked = new Set<Summary>()
  const seen = new Set<string>()
  for (const { a, b } of pairs.sort((x, y) => x.d - y.d)) {
    if (seen.has(a.join()) || seen.has(b.join())) continue
    picked.add(a)
    picked.add(b)
    seen.add(a.join())
    seen.add(b.join())
    if (picked.size === 48) break
  }
  return Array.from(picked)
}
export const closeCalls = opposingPairs()
export function estimate(candidate: Candidate, pool = training) {
  const nearest = pool
    .map((row) => ({ row, d: distance(candidate, row) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 11)
    .map((item) => item.row)
  const votes = nearest.reduce((n, r) => n + r[3], 0)
  return { nearest, votes, score: votes / nearest.length }
}
const auditPool = (pool: Summary[]) =>
  holdout.map((row) => ({
    truth: row[3],
    votes: estimate(row, pool).votes,
  }))
const originalAudit = auditPool(training)
const closeAudit = auditPool(closeCalls)
export function analysis(cut: number, pool = training) {
  const audit =
    pool === training
      ? originalAudit
      : pool === closeCalls
        ? closeAudit
        : auditPool(pool)
  const results = audit.map(({ votes, truth }) => ({
    votes,
    truth,
    flag: votes >= cut,
  }))
  const hits = results.filter((r) => r.flag && r.truth).length
  const falseAlarms = results.filter((r) => r.flag && !r.truth).length
  const misses = results.filter((r) => !r.flag && r.truth).length
  const correctPass = results.length - hits - falseAlarms - misses
  return {
    results,
    hits,
    falseAlarms,
    misses,
    correctPass,
    flagged: hits + falseAlarms,
  }
}
