// Each pair of hex digits is one row of the eight-pixel cartridge stamp.
const stamps: Record<string, string> = {
  classification: 'c3118630846188c3',
  regression: '010309352cc08000',
  forecast: '00101456298a8000',
  energy: '0c18307e0c183000',
  extract: '7e425a425a42427e',
  signals: '0010183a5f940000',
  review: '7e42424a52624438',
  guitar: '0306091a74eab870',
  pitch: '424242423c181818',
  tabs: '00ff24ff48ff0000',
  wine: '42427e3c1818187e',
  viewfinder: 'e781993c3c9981e7',
  split: '422418183c66a566',
  merges: '814224181818183c',
  markup: '0012244884422400',
  languages: '7e42425a667e2418',
  dictionary: '006696929292fe10',
  sampling: '7e81a58181a5817e',
  injection: '183c7edbff7e3c18',
  moderation: '3c428199a581427e',
  intent: '3c42020418001818',
  routing: '2466ff2418181818',
  workflow: 'e0a0fe0a0efc80e0',
  planner: '1818ff8181c3c300',
  retrieval: '3c4242423e070301',
  presence: '183c7effdbffdbdb',
  lights: '3c4281995a3c0018',
  leak: '18183c3c7eff7e3c',
  laundry: 'ff81ffbdc3dbbdff',
  solar: '18995a3c3c5a9918',
  scenes: '7e81819da581817e',
}
export function stamp(id: string) {
  const rows = stamps[id]
  if (!rows) throw Error(`Missing cover for ${id}`)
  let d = ''
  for (let y = 0; y < 8; y++) {
    const mask = Number.parseInt(rows.slice(y * 2, y * 2 + 2), 16)
    for (let x = 0; x < 8; x++)
      if (mask & (128 >> x)) d += `M${3 + x * 2} ${3 + y * 2}h2v2h-2z`
  }
  return d
}
