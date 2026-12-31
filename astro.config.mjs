// https://astro.build/config

import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
import partytown from "@astrojs/partytown";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import icon from "astro-icon";
import { copyFileSync } from "node:fs";
import { homeAssets } from "./scripts/home-assets.mjs";
import { remarkReadingTime } from "./remark-reading-time.mjs";

const highlighting = {
  syntaxHighlight: "shiki",
  shikiConfig: { themes: { light: "gruvbox-light-hard", dark: "gruvbox-dark-hard" } },
};

export default defineConfig({
  site: "https://jeremylondon.com/",

  markdown: unified({
    ...highlighting,
    remarkPlugins: [remarkReadingTime],
  }),

  integrations: [
    icon(),
    react(),
    mdx(highlighting),
    sitemap(),
    {
      name: "sitemap-alias",
      hooks: {
        "astro:build:done": ({ dir }) =>
          copyFileSync(new URL("sitemap-index.xml", dir), new URL("sitemap.xml", dir)),
      },
    },
    homeAssets(),
    partytown(),
  ],

  vite: {
    plugins: [tailwindcss()],
    server: {
      headers: {
        "Cross-Origin-Embedder-Policy": "credentialless",
        "Cross-Origin-Opener-Policy": "same-origin",
      },
    },
    preview: {
      headers: {
        "Cross-Origin-Embedder-Policy": "credentialless",
        "Cross-Origin-Opener-Policy": "same-origin",
      },
    },
  },

  devToolbar: {
    enabled: false
  }
});
