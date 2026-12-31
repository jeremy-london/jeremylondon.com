import { readFileSync, writeFileSync } from 'node:fs'

// Use the client bundle graph so lazy imports (radio, models, search) stay lazy.
export function homeAssets() {
  const imports = new Map()
  return {
    name: 'home-assets',
    hooks: {
      'astro:config:setup'({ updateConfig }) {
        updateConfig({
          vite: {
            plugins: [{
              name: 'home-client-imports',
              apply: 'build',
              generateBundle(_, bundle) {
                for (const chunk of Object.values(bundle)) {
                  if (chunk.type === 'chunk' && chunk.fileName.startsWith('_astro/')) {
                    imports.set('/' + chunk.fileName, chunk.imports)
                  }
                }
              },
            }],
          },
        })
      },
      'astro:build:done'({ dir }) {
        const page = new URL('index.html', dir)
        let html = readFileSync(page, 'utf8')
        const hints = new Set()
        for (const [, entry] of html.matchAll(/<script type="module" src="([^"]+)"/g)) {
          for (const file of imports.get(entry) ?? []) {
            if (file.startsWith('_astro/') && file.endsWith('.js')) {
              hints.add(`<link rel="modulepreload" fetchpriority="low" href="/${file}">`)
            }
          }
        }
        const layout = html.match(/<link rel="stylesheet" href="(\/_astro\/Layout\.[\w-]+\.css)">/)
        if (layout) {
          html = html.replace('<meta name="viewport"', `<link rel="preload" as="style" href="${layout[1]}"><meta name="viewport"`)
        }
        // Preserve cascade order. Leave the shared layout cacheable across visits.
        html = html.replace(/<link rel="stylesheet" href="\/(_astro\/(?:index|lesson-carousel)\.[\w-]+\.css)">/g,
          (tag, file) => {
            const css = readFileSync(new URL(file, dir), 'utf8')
            if (css.length > 40000 || /<\/style|url\(/i.test(css.replaceAll('url(/', ''))) return tag
            return `<style>${css}</style>`
          })
        writeFileSync(page, html.replace('</head>', () => [...hints].join('') + '</head>'))
      },
    },
  }
}
