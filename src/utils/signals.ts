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
export const archiveCases: Sample[] = [
  [156, 11],
  [177, 13],
  [161, 9],
  [145, 10],
  [173, 14],
  [166, 13],
  [183, 15],
  [152, 10],
  [39, 46],
  [52, 57],
  [35, 51],
  [42, 44],
  [44, 56],
  [49, 48],
  [36, 50],
  [40, 53],
  [89, 18],
  [91, 14],
  [88, 15],
  [96, 20],
  [92, 19],
  [85, 16],
  [90, 21],
  [83, 17],
]
export function forest(count: number, challenge = false) {
  const rand = generator()
  const data = Array.from({ length: 128 }, () => normal(rand))
  if (challenge) data.push(...archiveCases)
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
  ['https://studio.invalid/sessions', 0],
  ['https://giftcard-55.invalid/pickup', 1],
  ['https://book-club.invalid/meeting', 0],
  ['https://voucher.invalid/claim', 1],
  ['https://lift.invalid/10', 0],
  ['https://urgent.invalid/note', 1],
  ['https://schedule.invalid/tuesday', 0],
  ['https://surprise.invalid/today', 1],
  ['https://awards.invalid/prize', 0],
  ['https://prize-box.invalid/4', 1],
  ['https://park-12.invalid/photos', 0],
  ['https://bonus.invalid/07', 1],
  ['https://snow.invalid/conditions', 0],
  ['https://draw-4.invalid/claim', 1],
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
  ['https://map.invalid/trails', 0],
  ['https://prize.invalid/pickup', 1],
  ['https://radio.invalid/shows', 0],
  ['https://gift.invalid/claim', 1],
  ['https://summit.invalid/2027', 0],
  ['https://bonus-5.invalid/offer', 1],
  ['https://band.invalid/record', 0],
  ['https://prize-77.invalid/open', 1],
  ['https://pottery.invalid/catalog', 0],
  ['https://urgent.invalid/action', 1],
  ['https://camera-club.invalid/calendar', 0],
  ['https://draw.invalid/prize', 1],
  ['https://concert.invalid/lineup', 0],
  ['https://mail-21.invalid/claim', 1],
  ['https://coffee.invalid/menu', 0],
  ['https://gift-bag.invalid/reward', 1],
  ['https://repair.invalid/status', 0],
  ['https://parcel.invalid/notice', 1],
  ['https://campus.invalid/map', 0],
  ['https://ticket-98.invalid/urgent', 1],
  ['https://bikes.invalid/size-52', 0],
  ['https://winner-5.invalid/prize', 1],
  ['https://art.invalid/paintings', 0],
  ['https://delivery.invalid/claim', 1],
  ['https://high-country.invalid/weather', 0],
  ['https://urgent-mail.invalid/3', 1],
  ['https://theater.invalid/row3', 0],
  ['https://postcard.invalid/open', 1],
  ['https://album.invalid/tracks', 0],
  ['https://offer.invalid/claim-4', 1],
  ['https://county.invalid/claim', 0],
  ['https://notice-3.invalid/urgent', 1],
] as const
export function flags(s: string) {
  return [s.includes('-'), /\d/.test(s), /urgent|prize|claim/.test(s)]
}
export const addressCases = [
  ['https://film-festival.invalid/prize', 0],
  ['https://county.invalid/claim-form', 0],
  ['https://clinic.invalid/urgent-care', 0],
  ['https://club.invalid/2027-awards', 0],
  ['https://campus.invalid/lost-claim', 0],
  ['https://press.invalid/urgent-closures', 0],
  ['https://prints.invalid/size-8', 0],
  ['https://stage-3.invalid/calendar', 0],
  ['https://museum.invalid/prize2027', 0],
  ['https://chair-12.invalid/status', 0],
  ['https://update.invalid/notice', 1],
  ['https://transfer.invalid/open', 1],
  ['https://inbox.invalid/receipt', 1],
  ['https://billing.invalid/alert', 1],
  ['https://pickup.invalid/request', 1],
  ['https://parcel.invalid/fee', 1],
  ['https://reward.invalid/message', 1],
  ['https://forms.invalid/review', 1],
  ['https://drop.invalid/package', 1],
  ['https://account.invalid/reminder', 1],
] as const
export function urlScore(text: string, challenge = false) {
  const training = challenge ? [...examples, ...addressCases] : examples
  const chance = [0, 1].map((label) => {
    const rows = training.filter((row) => row[1] === label)
    return flags(text).reduce(
      (p, f, i) =>
        (p * (1 + rows.filter(([s]) => flags(s)[i] === f).length)) /
        (rows.length + 2),
      1,
    )
  })
  return chance[1] / (chance[0] + chance[1])
}
