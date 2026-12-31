import { describe, expect, it } from 'vitest'
import { extractionLimit, extractNotes } from '../src/utils/text-extraction'

describe('text extraction', () => {
  it('extracts explicit patterns and removes duplicates', () => {
    const result = extractNotes(
      'TODO: Review\n- [ ] Ship\n- [x] Done\nhttps://example.com.\nhttps://example.com\nhello@example.com 2026-12-30',
    )
    expect(result).toEqual({
      urls: ['https://example.com'],
      emails: ['hello@example.com'],
      dates: ['2026-12-30'],
      tasks: ['Review', 'Ship'],
    })
  })
  it('handles empty and oversized input', () => {
    expect(extractNotes('')).toEqual({
      urls: [],
      emails: [],
      dates: [],
      tasks: [],
    })
    expect(() => extractNotes('a'.repeat(extractionLimit + 1))).toThrow(
      RangeError,
    )
  })
})

it('keeps balanced URL punctuation and checks real calendar dates', () => {
  const fields = extractNotes(
    '(https://example.com/notes_(music)). 2026-02-29 2024-02-29 2026-04-31 1900-02-29 2000-02-29',
  )
  expect(fields.dates).toEqual(['2024-02-29', '2000-02-29'])
  expect(fields.urls).toEqual(['https://example.com/notes_(music)'])
})
