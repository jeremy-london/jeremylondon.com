import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

const previous = process.env.QUALITY_BASE
const server = (directory, port) => ({
  command: `python3 -m http.server ${port} --bind 127.0.0.1`,
  cwd: resolve(directory),
  url: `http://127.0.0.1:${port}/`,
})

export default defineConfig({
  testDir: '.',
  outputDir: resolve('.output/quality'),
  reporter: 'line',
  workers: 2,
  timeout: 60000,
  use: { serviceWorkers: 'block', screenshot: 'only-on-failure' },
  webServer: [
    server('dist', 4783),
    ...(previous ? [server(previous, 4784)] : []),
  ],
  projects: [
    ['phone', 'webkit', 390, 844, 'dark', 'winter'],
    ['compact', 'chromium', 320, 740, 'light', 'spring'],
    ['desktop', 'chromium', 1440, 900, 'dark', 'fall'],
    ['wide', 'webkit', 1920, 1080, 'light', 'summer'],
  ].map(([name, browserName, width, height, theme, season]) => ({
    name,
    metadata: { theme, season },
    use: {
      browserName,
      viewport: { width, height },
      isMobile: width < 600,
      deviceScaleFactor: width < 600 ? 3 : 1,
      hasTouch: width < 600,
      colorScheme: theme,
    },
  })),
})
