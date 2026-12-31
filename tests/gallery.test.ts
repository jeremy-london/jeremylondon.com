import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { cameraSettings } from '../src/utils/gallery'

describe('gallery metadata', () => {
  it('only reads shooting settings and skips personal fields', async () => {
    const jpeg = await sharp({
      create: { width: 8, height: 8, channels: 3, background: 'black' },
    })
      .withExif({
        IFD0: { Model: 'GR III', Artist: 'Do not show' },
        IFD2: {
          FNumber: '28/10',
          ExposureTime: '1/250',
          FocalLength: '183/10',
        },
      })
      .jpeg()
      .toBuffer()
    expect(cameraSettings(Uint8Array.from(jpeg))).toEqual([
      'GR III',
      '18.3 mm',
      'f/2.8',
      '1/250 s',
    ])
  })
  it('preserves subsecond shutter times even when not simple reciprocals', async () => {
    const jpeg = await sharp({
      create: { width: 8, height: 8, channels: 3, background: 'black' },
    })
      .withExif({ IFD2: { ExposureTime: '8/10' } })
      .jpeg()
      .toBuffer()
    expect(cameraSettings(jpeg)).toEqual(['0.8 s'])
  })
  it('ignores truncated and non-camera data', () => {
    expect(cameraSettings(new Uint8Array([255, 216, 255, 225, 255]))).toEqual(
      [],
    )
    expect(cameraSettings(new Uint8Array(2))).toEqual([])
  })
})
