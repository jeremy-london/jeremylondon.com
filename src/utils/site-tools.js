;(() => {
  const modelContext = document.modelContext || navigator.modelContext
  if (!window.isSecureContext || !modelContext?.registerTool) return

  const pageTargets = webmcpPageTargets
  const blogIndex = webmcpBlogIndex
  const siteOrigin = window.location.origin
  const contactTargets = {
    email: 'mailto:jeremy.c.london@gmail.com',
    form: pageTargets.contact,
    github: 'https://github.com/jeremy-london',
    linkedin: 'https://www.linkedin.com/in/jeremyclondon/',
  }

  const normalizeList = (value) => {
    if (!value) return []
    return String(value)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  const wildcardMatch = (haystack, term) => {
    if (!term) return true
    if (!term.includes('*')) return haystack.includes(term)
    const pieces = term.split('*')
    const prefix = pieces.shift()
    if (!haystack.startsWith(prefix)) return false
    let offset = prefix.length
    const tail = pieces.pop()
    for (const piece of pieces) {
      offset = haystack.indexOf(piece, offset)
      if (offset < 0) return false
      offset += piece.length
    }
    return offset <= haystack.length - tail.length && haystack.endsWith(tail)
  }

  const matchesQuery = (text, query) => {
    const terms = String(query || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)

    if (terms.length === 0) return true
    return terms.every((term) => wildcardMatch(text, term))
  }

  const filterPosts = ({
    query = '',
    category = '',
    tag = '',
    year = '',
    month = '',
    sort = 'newest',
  } = {}) => {
    const q = String(query).trim().toLowerCase()
    const categoryValues = normalizeList(category).map((value) =>
      value.toLowerCase(),
    )
    const tagValues = normalizeList(tag).map((value) => value.toLowerCase())
    const yearValues = normalizeList(year).map((value) => value.toLowerCase())
    const monthValue = String(month || '').trim()

    const matching = blogIndex.filter((post) => {
      const searchText = [
        post.title,
        post.excerpt,
        post.categoryLabel,
        post.tags.map((entry) => entry.label).join(' '),
        post.tags.map((entry) => entry.slug).join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      if (!matchesQuery(searchText, q)) return false
      if (
        categoryValues.length &&
        !categoryValues.includes(post.category.toLowerCase())
      )
        return false
      if (
        tagValues.length &&
        !tagValues.some((value) =>
          post.tags.some((tagEntry) => tagEntry.slug === value),
        )
      )
        return false
      if (yearValues.length && !yearValues.includes(post.year.toLowerCase()))
        return false
      if (monthValue && post.month !== monthValue) return false
      return true
    })

    const sorted = [...matching].sort((a, b) => {
      if (sort === 'oldest') return Date.parse(a.date) - Date.parse(b.date)
      if (sort === 'short') return a.readingTimeMinutes - b.readingTimeMinutes
      if (sort === 'long') return b.readingTimeMinutes - a.readingTimeMinutes
      return Date.parse(b.date) - Date.parse(a.date)
    })

    return sorted
  }

  const buildArchiveUrl = (params) => {
    const url = new URL(pageTargets.blog, siteOrigin)
    if (params.query) url.searchParams.set('q', params.query)
    if (params.category) url.searchParams.set('category', params.category)
    if (params.tag) url.searchParams.set('tag', params.tag)
    if (params.year) url.searchParams.set('year', params.year)
    if (params.month) url.searchParams.set('month', params.month)
    if (params.sort && params.sort !== 'newest')
      url.searchParams.set('sort', params.sort)
    return url.toString()
  }

  const registerWebMcp = async () => {
    if (window.__jeremyWebMcpAbortController) {
      window.__jeremyWebMcpAbortController.abort()
    }

    const controller = new AbortController()
    window.__jeremyWebMcpAbortController = controller

    const read = (name, title, description, execute) => ({
      name,
      title,
      description,
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true },
      execute: async () => execute(),
    })
    const action = (name, title, description, key, values, execute) => ({
      name,
      title,
      description,
      inputSchema: {
        type: 'object',
        properties: { [key]: { type: 'string', enum: values } },
        required: [key],
      },
      annotations: { readOnlyHint: false },
      execute: async (input) => execute(input[key]),
    })
    const navigate = (url) => {
      window.location.assign(url)
      return { success: true, url }
    }
    const preferences = () => {
      const state = document.documentElement.dataset
      return {
        theme: state.theme,
        themePreference: state.themePreference,
        season: state.season,
        seasonPreference: state.seasonPreference,
        autoSeason: state.autoSeason,
      }
    }
    const preferenceTool = (key, values, description) =>
      action(
        `set_site_${key}`,
        `Set site ${key}`,
        description,
        key,
        values,
        (value) => {
          document.dispatchEvent(
            new CustomEvent(`set-${key}`, {
              detail: value === 'system' ? 'auto' : value,
            }),
          )
          return { success: true, preferences: preferences() }
        },
      )

    const tools = [
      read(
        'get_site_directory',
        'Site directory',
        'List public pages, mountain sections, contact links and feeds without opening them.',
        () => ({
          pages: pageTargets,
          contact: contactTargets,
          feed: '/rss.xml',
          experiments: webmcpExperiments.length,
          articles: blogIndex.length,
        }),
      ),
      read(
        'get_site_preferences',
        'Read appearance',
        'Read selected and resolved day and season settings without changing them.',
        preferences,
      ),
      read(
        'list_experiments',
        'Browse experiments',
        'List the available lessons, input types, IDs and URLs. Does not open lessons or access samples.',
        () => ({ experiments: webmcpExperiments }),
      ),
      action(
        'open_experiment',
        'Open experiment',
        'Navigate to a lesson by ID. Does not start a camera, microphone, audio or training. Leaving an experiment can discard unsaved samples.',
        'id',
        webmcpExperiments.map((item) => item.id),
        (id) => navigate(webmcpExperiments.find((item) => item.id === id).url),
      ),
      action(
        'open_blog_post',
        'Open an article',
        'Navigate to a published article by ID from search_blog_posts.',
        'id',
        blogIndex.map((post) => post.id),
        (id) => navigate(`${pageTargets.blog}/${id}/`),
      ),
      preferenceTool(
        'theme',
        ['auto', 'system', 'light', 'dark'],
        'Save day (light), night (dark), or auto by Denver sunrise and sunset. System is an alias for auto.',
      ),
      preferenceTool(
        'season',
        ['auto', 'winter', 'spring', 'summer', 'fall'],
        'Save a seasonal landscape or return to automatic Denver seasons.',
      ),
      {
        name: 'search_blog_posts',
        title: 'Search blog posts',
        description:
          "Searches Jeremy London's blog posts by text, category, tag, year, or month and returns matching post metadata. Does not navigate or change the page.",
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description:
                'Free-text search across titles, excerpts, categories, and tags.',
            },
            category: {
              type: 'string',
              description: 'One or more category slugs, comma-separated.',
            },
            tag: {
              type: 'string',
              description: 'One or more tag slugs, comma-separated.',
            },
            year: {
              type: 'string',
              description: 'One or more years, comma-separated.',
            },
            month: {
              type: 'string',
              description: 'A month in YYYY-MM format.',
            },
            sort: {
              type: 'string',
              enum: ['newest', 'oldest', 'short', 'long'],
              default: 'newest',
              description: 'Sort order for the returned posts.',
            },
            limit: {
              type: 'integer',
              minimum: 1,
              maximum: 20,
              default: 10,
              description: 'Maximum number of posts to return.',
            },
          },
        },
        annotations: { readOnlyHint: true, untrustedContentHint: true },
        execute: async (input = {}) => {
          const limit = Number.isFinite(Number(input.limit))
            ? Math.max(1, Math.min(20, Number(input.limit)))
            : 10
          const matches = filterPosts(input)
          const results = matches.slice(0, limit).map((post) => ({
            id: post.id,
            excerpt: post.excerpt,
            readingTimeMinutes: post.readingTimeMinutes,
            title: post.title,
            url: `${pageTargets.blog}/${post.id}/`,
            date: post.date,
            category: post.categoryLabel,
            tags: post.tags.map((tag) => tag.label),
          }))
          return {
            total: matches.length,
            returned: results.length,
            posts: results,
          }
        },
      },
      {
        name: 'open_blog_archive',
        title: 'Open blog archive',
        description:
          'Opens the blog archive with the requested search, category, tag, year, month, or sort filters applied. Changes the current page.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Free-text search query.' },
            category: {
              type: 'string',
              description: 'Category slug or comma-separated category slugs.',
            },
            tag: {
              type: 'string',
              description: 'Tag slug or comma-separated tag slugs.',
            },
            year: {
              type: 'string',
              description: 'Year or comma-separated years.',
            },
            month: {
              type: 'string',
              description: 'A month in YYYY-MM format.',
            },
            sort: {
              type: 'string',
              enum: ['newest', 'oldest', 'short', 'long'],
              default: 'newest',
              description: 'Sort order.',
            },
          },
        },
        annotations: { readOnlyHint: false },
        execute: async (input = {}) => {
          window.location.assign(buildArchiveUrl(input))
          return { success: true, url: buildArchiveUrl(input) }
        },
      },
      {
        name: 'open_site_page',
        title: 'Open site page',
        description:
          'Opens one of the main site pages. Changes the current page.',
        inputSchema: {
          type: 'object',
          properties: {
            page: {
              type: 'string',
              enum: Object.keys(pageTargets),
              description: 'The page to open.',
            },
          },
          required: ['page'],
        },
        annotations: { readOnlyHint: false },
        execute: async ({ page } = {}) => {
          const target = pageTargets[page]
          if (!target) return { error: 'page is required' }
          window.location.assign(target)
          return { success: true, url: target }
        },
      },
      {
        name: 'open_rss_feed',
        title: 'Open RSS feed',
        description:
          "Opens Jeremy London's RSS feed. Changes the current page.",
        inputSchema: {
          type: 'object',
          properties: {},
        },
        annotations: { readOnlyHint: false },
        execute: async () => {
          window.location.assign('/rss.xml')
          return { success: true, url: '/rss.xml' }
        },
      },
      {
        name: 'open_contact_channel',
        title: 'Open contact channel',
        description:
          "Opens Jeremy London's email, contact form, GitHub profile, or LinkedIn profile. Changes the current page or opens a mail client.",
        inputSchema: {
          type: 'object',
          properties: {
            channel: {
              type: 'string',
              enum: ['email', 'form', 'github', 'linkedin'],
              description: 'The contact channel to open.',
            },
          },
          required: ['channel'],
        },
        annotations: { readOnlyHint: false },
        execute: async ({ channel } = {}) => {
          const target = contactTargets[channel]
          if (!target) return { error: 'channel is required' }
          window.location.assign(target)
          return { success: true, url: target }
        },
      },
    ]

    const path = window.location.pathname?.replace(/\/+$/, '')
    const lessons = webmcpExperiments.filter(
      (item) => item.url.split('?')[0] === path,
    )
    if (lessons.length) {
      tools.push(
        read(
          'describe_current_experiment',
          'Explain this model lab project',
          'Return the active lesson, input type, practice steps and a check for interpreting its output. Does not read samples, start devices or change the page.',
          () => {
            const selected =
              lessons.length > 1
                ? document.querySelector('select[data-lesson]')?.value
                : undefined
            const lesson =
              lessons.find((item) => item.id === selected) ?? lessons[0]
            return { ...lesson, ...experimentGuides[lesson.id] }
          },
        ),
      )
    }

    for (const tool of tools) {
      if (controller.signal.aborted) return
      const { execute, inputSchema } = tool
      inputSchema.additionalProperties = false
      for (const field of Object.values(inputSchema.properties)) {
        if (field.type === 'string') field.maxLength = 256
      }
      // Also enforce the schema for clients that bypass browser validation.
      tool.execute = async (input = {}) => {
        if (!input || typeof input !== 'object' || Array.isArray(input))
          return { error: 'Expected an object' }
        for (const key of inputSchema.required || []) {
          if (!Object.hasOwn(input, key)) return { error: `${key} is required` }
        }
        for (const [key, value] of Object.entries(input)) {
          if (!Object.hasOwn(inputSchema.properties, key))
            return { error: 'Unknown parameter' }
          const field = inputSchema.properties[key]
          const valid =
            field.type === 'integer'
              ? Number.isInteger(value) &&
                value >= field.minimum &&
                value <= field.maximum
              : typeof value === 'string' &&
                value.length <= field.maxLength &&
                (!field.enum || field.enum.includes(value))
          if (!valid) return { error: `Invalid ${key}` }
        }
        return execute(input)
      }
      try {
        await modelContext.registerTool(tool, { signal: controller.signal })
      } catch (error) {
        if (!controller.signal.aborted)
          console.warn(`WebMCP registration failed for ${tool.name}`, error)
      }
    }
  }

  const start = () => {
    void registerWebMcp().catch((error) => {
      console.warn('WebMCP registration failed', error)
    })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true })
  } else {
    start()
  }

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) start()
  })
  window.addEventListener('pagehide', () => {
    window.__jeremyWebMcpAbortController?.abort()
    window.__jeremyWebMcpAbortController = undefined
  })
})()
