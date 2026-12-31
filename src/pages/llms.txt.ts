import { latestPosts } from '@utils/content'
import { projects } from '@utils/projects'
import type { APIRoute } from 'astro'

export const GET: APIRoute = ({ site }) => {
  const link = (name: string, path: string) => {
    const url = new URL(path, site)
    if (!url.pathname.endsWith('/')) url.pathname += '/'
    return `- [${name.replace(/([[\]])/g, '\\$1')}](${url})`
  }
  const lines = [
    '# Jeremy London',
    '',
    '> Personal site of Jeremy London, an engineering leader in Denver. Writing and interactive projects about machine learning, security, building software, photography, snowboarding and guitar.',
    '',
    '## Start here',
    '',
    `- [Home](${site})`,
    `- [Home in Markdown](${site}home.md)`,
    link('About and career timeline', '/about'),
    link('Interactive case studies', '/work'),
    link('What I am working on', '/now'),
    link('Photography and digital darkroom', '/photography'),
    link('Workbench', '/workbench'),
    link('Site stack', '/stack'),
    link('Contact', '/contact'),
    link('Privacy', '/privacy-policy'),
    link('Terms', '/terms-of-service'),
    '',
    '## Model lab',
    '',
    link('Model lab and guide', '/lab'),
    link('Challenges', '/challenges'),
    ...projects.map((p) => `${link(p.name, p.url)}: ${p.title}`),
    '',
    '## Writing',
    '',
    link('Search the archive', '/blog'),
    link('Reading trails', '/trails'),
    ...latestPosts.map(
      ({ id, data }) =>
        `${link(data.title, `/blog/${id}`)}: ${data.publishDate.toISOString().slice(0, 10)}`,
    ),
    '',
    '## Resources',
    '',
    `- [RSS](${site}rss.xml)`,
    `- [Sitemap](${site}sitemap.xml)`,
    `- [Search index](${site}find.json)`,
    '',
    'Browsers with WebMCP support can discover tools for site navigation, article search and lab guides. Saved experiments, reading history and passport stamps stay in the visitor’s browser.',
    '',
  ]
  return new Response(lines.join('\n'))
}
