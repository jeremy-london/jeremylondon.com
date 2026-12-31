import type { Category } from '@data/category'
import { cleanMDXContent } from './content-core.js'
import { getReadingTimeDetails } from './reading-time.js'
import { slugifyTag } from './tags'
import { workshops } from './workshops'

type BlogPost = {
  id: string
  data: {
    title: string
    excerpt: string
    category: string
    tags?: string[]
    publishDate: Date
  }
  body: string
}

export const buildWebmcpBlogIndex = (
  posts: BlogPost[] = [],
  categories: Category[] = [],
) =>
  posts.map((post) => ({
    id: post.id,
    title: post.data.title,
    excerpt: post.data.excerpt,
    category: post.data.category,
    categoryLabel:
      categories.find((category) => category.slug === post.data.category)
        ?.title ?? post.data.category,
    tags: (post.data.tags ?? []).map((tag: string) => ({
      label: tag,
      slug: slugifyTag(tag),
    })),
    date: post.data.publishDate.toISOString(),
    year: String(post.data.publishDate.getFullYear()),
    month: post.data.publishDate.toISOString().slice(0, 7),
    readingTimeMinutes: getReadingTimeDetails(cleanMDXContent(post.body))
      .readingTimeMinutes,
  }))

export const webmcpPageTargets = {
  cases: '/work',
  trails: '/trails',
  workbench: '/workbench',
  challenges: '/challenges',
  timeline: '/about#timeline',
  photos: '/photography',
  passport: '/passport',
  now: '/now',
  home: '/',
  summit: '/#summit',
  village: '/#village',
  work: '/#work',
  blog: '/blog',
  lab: '/lab',
  lessons: '/lab#lessons',
  guide: '/lab#guide',
  about: '/about',
  stack: '/stack',
  contact: '/contact',
  rss: '/rss/',
  privacy: '/privacy-policy',
  terms: '/terms-of-service',
}

export const webmcpExperiments = [
  [
    'decision',
    'Choose an option, answer yes or no, or give a rating',
    '/lab/decision',
    'text',
  ],
  [
    'zero-shot',
    'Sort requests by describing each category',
    '/lab/zero-shot',
    'text',
  ],
  [
    'safety',
    'Sensitive data detection and review thresholds',
    '/lab/safety',
    'simulation',
  ],
  [
    'classification',
    'Classification: rental shop demand',
    '/lab/classification',
    'simulated data',
  ],
  [
    'regression',
    'Regression: snowboard glide distance',
    '/lab/regression',
    'simulated data',
  ],
  [
    'forecast',
    'Time series: forecast rider arrivals',
    '/lab/forecast',
    'simulated data',
  ],
  [
    'train',
    'Train a network to spot patterns or predict motion blur',
    '/lab/train',
    'simulated data',
  ],
  [
    'motion',
    'Latent motion prediction versus persistence',
    '/lab/motion',
    'simulation',
  ],
  [
    'tone',
    'Classify guitar pedals or appliance sounds',
    '/lab/tone',
    'microphone',
  ],
  [
    'pitch',
    'See guitar pitch, frets and MIDI notes',
    '/lab/pitch',
    'microphone',
  ],
  [
    'photos',
    'Sort photos by taste or lens and map similar frames',
    '/lab/photos',
    'photos',
  ],
  ['signals', 'Spot unusual logs and suspicious URLs', '/lab/signals', 'text'],
  [
    'energy',
    'Forecast room temperature and plan energy use',
    '/lab/energy',
    'simulation',
  ],
  [
    'review',
    'Estimate change risk with repository history',
    '/lab/review',
    'simulation',
  ],
  ['tabs', 'Estimate difficulty from ASCII guitar tabs', '/lab/tabs', 'text'],
  [
    'search',
    'Compare two search models and spot repeated results',
    '/lab/search',
    'text',
  ],
  ['camera', 'Pose prediction', '/lab/camera', 'camera'],
  ['text', 'Teach two text models to sort guest messages', '/lab/text', 'text'],
  ['extract', 'Extract note fields as JSON', '/lab/extract', 'text'],
  ['tokens', 'Train a tiny attention language model', '/lab/tokens', 'text'],
  ['agent', 'Train a local tool router', '/lab/agent', 'text'],
  ['wine', 'Find wines that match your tasting notes', '/lab/wine', 'text'],
  ['guitar', 'Play a virtual guitar', '/lab/guitar', 'instrument'],
  [
    'viewfinder',
    'Ricoh viewfinder and postcard',
    '/lab/viewfinder',
    'illustration',
  ],
  [
    'sound',
    'Classify snaps, claps, whistles or guitar',
    '/lab/sound',
    'microphone',
  ],
  [
    'banana',
    'Banameter: banana ripeness',
    '/lab/vision?lesson=banana',
    'drawings, photos or camera',
  ],
  [
    'custom',
    'Train your own image labels',
    '/lab/vision?lesson=custom',
    'photos or camera',
  ],
  ['gaze', 'Eye gaze', '/lab/vision?lesson=gaze', 'photos or camera'],
  ['tilt', 'Head tilt', '/lab/vision?lesson=tilt', 'photos or camera'],
  [
    'paper',
    'Play Snake with paper arrows',
    '/lab/vision?lesson=paper',
    'camera',
  ],
  [
    'finger',
    'Play Snake with finger directions',
    '/lab/vision?lesson=finger',
    'camera',
  ],
  ...workshops.map(({ id, title }) => [
    id,
    title,
    `/lab/${id}`,
    'editable examples',
  ]),
].map(([id, title, url, input]) => ({ id, title, url, input }))
