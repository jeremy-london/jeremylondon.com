import sharp from 'sharp'
import { expect, it } from 'vitest'
import { socialCard } from '../src/utils/social-card'

it.each([
  ['/', 'sunrise'],
  ['/about/', 'sunrise'],
  ['/blog', 'writing'],
  ['/blog/utc-months-and-local-years/', 'writing'],
  ['/tag/ai/', 'writing'],
  ['/lab/', 'model-lab'],
  ['/lab/train', 'model-lab'],
])('uses a full-size share image for %s', async (path, name) => {
  const card = socialCard(path)
  expect(card.image).toBe(`/social/${name}.jpg`)
  expect(card.alt).toContain('Jeremy London')
  expect(await sharp(`public${card.image}`).metadata()).toMatchObject({
    width: 1200,
    height: 630,
    format: 'jpeg',
  })
})
