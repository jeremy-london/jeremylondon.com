import { expect, it } from 'vitest'
import { collect, progressOf } from '../src/utils/passport'

it('counts unique articles and seasons, never invalid stamps', () => {
  const stamps = new Set<string>()
  for (const item of [
    'spring',
    'spring',
    'fall',
    'winter',
    'article:a',
    'article:a',
    'article:b',
    'bad',
    'photo',
  ])
    collect(stamps, item)
  expect(progressOf(stamps)).toEqual(['photo'])
  collect(stamps, 'article:c')
  collect(stamps, 'summer')
  expect(progressOf(stamps).sort()).toEqual(['photo', 'reader', 'seasons'])
})
