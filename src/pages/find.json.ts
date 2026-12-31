import { type Entry, pagePath } from '@utils/discover'
import { projects } from '@utils/projects'
import { webmcpBlogIndex, webmcpPageTargets } from '@utils/webmcp'
export function GET() {
  const names: Record<string, string> = {
    home: 'Home',
    summit: 'Summit',
    village: 'London Village',
    work: 'My background',
    blog: 'Writing',
    lab: 'Model lab',
    lessons: 'ML lessons',
    guide: 'Lab guide',
    about: 'About Jeremy',
    stack: 'Site stack',
    contact: 'Contact',
    rss: 'RSS feed',
    privacy: 'Privacy',
    terms: 'Terms of service',
    photos: 'Photography and digital darkroom',
    cases: 'Case studies',
    trails: 'Reading trails',
    workbench: 'Workbench',
    timeline: 'Personal timeline',
    challenges: 'Model challenges',
    passport: 'Village passport',
    now: 'Right now',
  }
  const entries: Entry[] = [
    ...Object.entries(webmcpPageTargets).map(
      ([key, url]): Entry => [names[key] || key, url, 'Page', key],
    ),
    ['Bookmarks', '/trails#bookmarks', 'Writing', 'saved posts'],
    ['Reading history', '/trails#history', 'Writing', 'continue progress'],
    ['Village friends', '/passport#residents', 'Passport', 'residents'],
    ['Powder days', '/passport#powder', 'Passport', 'snow report'],
    ...projects.map(
      (p) => [p.name, p.url, 'Model lab', `${p.group} ${p.title}`] as Entry,
    ),
    ...webmcpBlogIndex.map(
      (p) =>
        [
          p.title,
          `/blog/${p.id}/`,
          'Writing',
          `${p.categoryLabel} ${p.tags.map((t) => t.label).join(' ')} ${p.year}`,
        ] as Entry,
    ),
  ]
  return Response.json(
    entries.map(([title, path, ...rest]) => [title, pagePath(path), ...rest]),
  )
}
