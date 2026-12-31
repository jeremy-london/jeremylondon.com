import { readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  addVisit,
  readShelf,
  trailIndex,
  writeShelf,
} from '../src/components/blog/reading-shelf'
import { trails } from '../src/components/blog/trails'

function store() {
  let raw = ''
  return {
    getItem: () => raw,
    setItem: (_key: string, value: string) => {
      raw = value
    },
  }
}
it('keeps the furthest point per article and orders by latest visit', () => {
  const db = store()
  const shelf = readShelf(db)
  addVisit(shelf, 'first', 48)
  addVisit(shelf, 'later', 100)
  addVisit(shelf, 'first', 0)
  shelf.bookmarks.push('later')
  writeShelf(shelf, db)
  expect(readShelf(db)).toEqual({
    bookmarks: ['later'],
    history: [
      { id: 'first', position: 48 },
      { id: 'later', position: 100 },
    ],
  })
})
it('keeps bookmarks independent of reading history', () => {
  const db = store()
  const shelf = readShelf(db)
  shelf.bookmarks.push('first')
  addVisit(shelf, 'first', 100)
  shelf.history = []
  writeShelf(shelf, db)
  expect(readShelf(db)).toEqual({ history: [], bookmarks: ['first'] })
})
it('survives malformed state, drops unsafe links and validates percentages', () => {
  const db = store()
  db.setItem('', '{')
  expect(readShelf(db).history).toEqual([])
  db.setItem(
    '',
    JSON.stringify({
      bookmarks: [
        'sane-post',
        'sane-post',
        '../x',
        'javascript:alert(1)',
        null,
      ],
      history: [
        { id: 'valid', position: 57 },
        { id: 'invalid', position: 101 },
        { id: 'fake', position: '54' },
        null,
      ],
    }),
  )
  expect(readShelf(db)).toEqual({
    bookmarks: ['sane-post'],
    history: [{ id: 'valid', position: 57 }],
  })
})
it('recommends the first unfinished article and recognizes completed trails', () => {
  const shelf = readShelf(store())
  const ids = ['first', 'second', 'third']
  addVisit(shelf, 'third', 100)
  addVisit(shelf, 'first', 100)
  addVisit(shelf, 'second', 84)
  expect(trailIndex(ids, shelf)).toBe(1)
  addVisit(shelf, 'second', 100)
  expect(trailIndex(ids, shelf)).toBe(-1)
})

it('keeps each reading stop on one trail with a real post and a safe local ID', () => {
  const ids = trails.flatMap((trail) => trail.posts)
  expect(new Set(ids).size).toBe(ids.length)
  const files = readdirSync('src/content/blog').map((file) =>
    file.replace(/\.mdx?$/, ''),
  )
  const db = store()
  writeShelf({ bookmarks: ids, history: [] }, db)
  expect(readShelf(db).bookmarks).toEqual(ids)
  for (const id of ids) expect(files).toContain(id)
})
