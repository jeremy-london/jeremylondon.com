# [jeremylondon.com](https://jeremylondon.com/)

My personal site, writing archive and browser-based model lab. I live in Denver, so the mountain follows Denver’s sunrise, sunset and seasons.

<a href="https://jeremylondon.com/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="artifacts/home-night.jpg">
    <img src="artifacts/home-day.jpg" width="100%" alt="Jeremy London’s homepage with a Colorado mountain, pixel gondolas and London Village.">
  </picture>
</a>

## Take a run

- [London Village](https://jeremylondon.com/#village) is the little town at the bottom of the hill. The wine shop turns into a concert at night. You can sit in on guitar.
- [Model Lab](https://jeremylondon.com/lab/) has 50 experiments. Start with [Morning Rush](https://jeremylondon.com/lab/classification/). Train on snowboard rental bookings, add snowfall and see whether you’d call in another person for the morning shift.
- [Writing](https://jeremylondon.com/blog/) puts each post on a mountain trail. Pick a stop, search the archive or [subscribe over RSS](https://jeremylondon.com/rss.xml).

## Run it locally

Use Node.js 24 and pnpm 12.31.0. No environment variables are required to build or browse the site.

```sh
git clone https://github.com/jeremy-london/jeremylondon.com.git
cd jeremylondon.com
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Astro prints, usually <http://localhost:4321>. Try the lab on localhost or HTTPS so the browser can ask for camera and microphone access. The [contact form](src/components/contact-form.astro) sends real messages through Web3Forms. Replace the form key and analytics settings if you deploy a fork.

## How it works

Astro builds static HTML from [routes](src/pages/) and [MDX posts](src/content/blog/). Most interactions use TypeScript, SVG and canvas. Selected demos use React. The lab loads model files when an experiment needs them. ONNX Runtime Web uses WebGPU where available and falls back to CPU execution through WebAssembly.

| If you want to change               | Start here                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| Mountain, gondolas and town         | [Summit](src/components/summit.astro) and [London Village](src/components/mountain-town.astro) |
| Writing and reading                 | [Archive](src/components/blog-explorer.astro) and [reader styles](src/styles/reader.css)       |
| Experiments                         | [Lab routes](src/pages/lab/), [model assets](public/ml/) and [test notes](LAB-AUDIT.md)        |
| Typography, colors and interactions | [Design notes](DESIGN.md) and [styles](src/styles/)                                            |
| Link previews                       | [Card selection](src/utils/social-card.ts) and [1200 × 630 JPEGs](public/social/)              |

## Check a change

```sh
pnpm check
pnpm test
pnpm build
python3 scripts/audit-links.py
pnpm preview
```

The link audit reads the built site in `dist/`. [GitHub Actions](.github/workflows/deploy.yml) builds and publishes it to GitHub Pages on pushes to `main`.

[MIT license](LICENSE). Bundled models, runtimes and fonts have their own licenses and notices under [public](public/).
