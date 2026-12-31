export const extractionLimit = 20_000

/** Extract explicit patterns from notes without sending text to a service. */
export function extractNotes(text: string) {
  if (text.length > extractionLimit)
    throw new RangeError('Text exceeds 20,000 characters.')
  const unique = (items: string[]) => [...new Set(items)]
  const urls = unique(
    (text.match(/https?:\/\/[^\s<>"']+/gi) ?? []).map((url) =>
      url.replace(/[.,;:!?\])}]+$/, ''),
    ),
  )
  const emails = unique(
    text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [],
  )
  const dates = unique(
    text.match(/\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g) ?? [],
  )
  const tasks = unique(
    text.split(/\r?\n/).flatMap((line) => {
      const match = line.match(
        /^\s*(?:[-*]\s*\[ \]|(?:[-*]\s*)?TODO:)\s*(.+?)\s*$/i,
      )
      return match ? [match[1]] : []
    }),
  )
  return { urls, emails, dates, tasks }
}
