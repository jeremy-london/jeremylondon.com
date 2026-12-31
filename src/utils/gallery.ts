// Only inspect the JPEG header and the two directories with camera settings.
// No GPS, serial numbers, embedded thumbnails, comments or maker notes.
export function cameraSettings(data: Uint8Array): string[] {
  const jpeg = new DataView(data.buffer, data.byteOffset, data.length)
  if (data.length < 4 || jpeg.getUint16(0) !== 0xffd8) return []
  for (let pos = 2; pos + 4 <= data.length; ) {
    const marker = jpeg.getUint16(pos)
    if (marker === 0xffda || marker === 0xffd9) break
    const end = pos + 2 + jpeg.getUint16(pos + 2)
    if (end > data.length || end <= pos + 4) break
    if (
      marker === 0xffe1 &&
      end >= pos + 18 &&
      jpeg.getUint32(pos + 4) === 0x45786966 &&
      jpeg.getUint16(pos + 8) === 0
    ) {
      const bytes = data.subarray(pos + 10, end)
      const exif = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
      const little = exif.getUint16(0) === 0x4949
      const short = (i: number) => exif.getUint16(i, little)
      const long = (i: number) => exif.getUint32(i, little)
      if ((!little && short(0) !== 0x4d4d) || short(2) !== 42) return []
      const settings = new Map<number, string>()
      function read(offset: number, nested = false) {
        if (offset < 8 || offset + 2 > bytes.length) return
        const count = Math.min(short(offset), 256)
        for (let i = 0; i < count; i++) {
          const at = offset + 2 + 12 * i
          if (at + 12 > bytes.length) break
          const tag = short(at),
            type = short(at + 2),
            size = long(at + 4),
            value = long(at + 8)
          if (tag === 0x8769 && !nested && type === 4 && size === 1)
            read(value, true)
          if (tag === 0x110 && type === 2 && size > 0 && size <= 64) {
            const start = size <= 4 ? at + 8 : value
            const name = new TextDecoder()
              .decode(bytes.subarray(start, start + size))
              .split('\0')[0]
              .trim()
            if (name) settings.set(tag, name)
          }
          if (type === 3 && size === 1 && tag === 0x8827)
            settings.set(tag, `ISO ${short(at + 8)}`)
          if (type !== 5 || size !== 1 || value + 8 > bytes.length) continue
          const num = long(value),
            den = long(value + 4)
          if (!num || !den) continue
          const x = Math.round((num / den) * 100) / 100
          if (tag === 0x920a) settings.set(tag, `${x} mm`)
          if (tag === 0x829d) settings.set(tag, `f/${x}`)
          if (tag === 0x829a)
            settings.set(
              tag,
              num < den && den % num === 0
                ? `1/${den / num} s`
                : `${Number((num / den).toPrecision(5))} s`,
            )
        }
      }
      read(long(4))
      return [0x110, 0x920a, 0x829d, 0x829a, 0x8827].flatMap(
        (tag) => settings.get(tag) ?? [],
      )
    }
    pos = end
  }
  return []
}
