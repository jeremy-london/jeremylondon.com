import { latestPosts } from '@utils/content'
import type { APIRoute } from 'astro'

export const GET: APIRoute = ({ site }) => {
  const text = `# Jeremy London

I lead teams building AI and security tools. I started in military communications, worked on aerospace and manufacturing software, and helped take a machine learning startup from prototype to production.

## Explore

- [About me](${site}about/)
- [Interactive case studies](${site}work/)
- [Train a model in your browser](${site}lab/)
- [Reading trails](${site}trails/)
- [Photography](${site}photography/)
- [Workbench](${site}workbench/)
- [Contact](${site}contact/)

## Latest writing

${latestPosts
  .slice(0, 4)
  .map(({ id, data }) => `- [${data.title}](${site}blog/${id}/)`)
  .join('\n')}

[All writing](${site}blog/) | [Full directory](${site}llms.txt) | [RSS](${site}rss.xml)
`
  return new Response(text, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
