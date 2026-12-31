export type Entry = [
  title: string,
  href: string,
  section: string,
  keywords: string,
]
const fold = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
export function match(docs: Entry[], input: string) {
  const query = fold(input.trim())
  if (!query) return docs.slice(0, 8)
  const terms = query.split(/\s+/)
  return docs
    .flatMap((entry) => {
      const title = fold(entry[0])
      const text = `${title} ${fold(`${entry[2]} ${entry[3]}`)}`
      if (!terms.every((word) => text.includes(word))) return []
      const score =
        title === query
          ? 4
          : title.startsWith(query)
            ? 3
            : title.includes(query)
              ? 2
              : terms.some((word) => title.includes(word))
                ? 1
                : 0
      return [{ entry, score }]
    })
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry)
}

// Pages serves directory routes. Preserve query-based lessons and fragment links.
export function pagePath(path: string) {
  return path.replace(/^([^?#]*[^/?#])(?=[?#]|$)/, '$1/')
}
