export const extractionLimit = 20_000

// Strip sentence punctuation but preserve balanced delimiters in paths.
function cleanLink(url: string) {
  const opens = '([{'
  const closes = ')]}'
  const balance = [0, 0, 0]
  for (const c of url) {
    if (opens.includes(c)) balance[opens.indexOf(c)]++
    if (closes.includes(c)) balance[closes.indexOf(c)]--
  }
  let end = url.length
  while (end) {
    const c = url[end - 1]
    const i = closes.indexOf(c)
    if (i >= 0 && balance[i] < 0) balance[i]++
    else if (!'.,;:!?'.includes(c)) break
    end--
  }
  return url.slice(0, end)
}

/** Extract explicit patterns from notes without sending text to a service. */
export function extractNotes(text: string) {
  if (text.length > extractionLimit)
    throw new RangeError('Text exceeds 20,000 characters.')
  const unique = (items: string[]) => [...new Set(items)]
  const urls = unique(
    (text.match(/https?:\/\/[^\s<>"']+/gi) ?? [])
      .map(cleanLink)
      .filter((url) => {
        try {
          return Boolean(new URL(url).hostname)
        } catch {
          return false
        }
      }),
  )
  const emails = unique(
    text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [],
  )
  const dates = unique(
    (text.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? []).filter((value) => {
      const date = new Date(`${value}T00:00:00Z`)
      return (
        Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
      )
    }),
  )
  const tasks = unique(
    text.split(/\r?\n/).flatMap((line) => {
      const match = line.match(
        /^\s*(?:[-*]\s*\[ \]|(?:[-*]\s*)?TODO:)\s*(.+?)\s*$/i,
      )
      return match?.[1].trim() ? [match[1].trim()] : []
    }),
  )
  return { urls, emails, dates, tasks }
}
