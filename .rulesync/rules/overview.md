---
root: true
targets: ["*"]
description: "Project overview, workflow, and rulesync source-of-truth guidance"
globs: ["**/*"]
---

# Project Overview

Jeremy London’s personal site brings together his work, writing, photography and browser-based model lab. Astro builds static pages with MDX, interactive islands and local inference. Use the design-system and editorial-voice skills for the site’s visual language and writing.

## Product Shape

- `src/pages/` contains Astro routes.
- `src/components/` contains reusable Astro and React components.
- `src/content/` contains blog content collections.
- `src/styles/` contains global styling.
- `public/` contains static assets.

Keep site changes focused and editorially quiet. Write in Jeremy’s own voice. A photo, a guitar idea, a bottle of wine or a day snowboarding in Colorado deserves as much room as engineering, leadership, security or machine learning. Use plain hyphens in published copy.

Active blog posts must not be future-dated. When adding or editing an active post, set `publishDate` to today or an earlier date; if the intended publish date is in the future, keep `draft: true` until that date.

## Agent System

`.rulesync/` is the source of truth for every agent-facing artifact. Generated folders such as `.claude/`, `.codex/`, `.agents/`, and `.github/` are outputs, not long-term editing surfaces.

- Rules live in `.rulesync/rules/`.
- Commands live in `.rulesync/commands/`.
- Subagents live in `.rulesync/subagents/`.
- Skills live in `.rulesync/skills/` and should target all supported coding agents unless there is a concrete tool-specific reason not to.
- Hooks live in `.rulesync/hooks.json` and `.rulesync/hooks/`.
- Permissions live in `.rulesync/permissions.json`.
- MCP servers live in `.rulesync/mcp.json`.

When changing generated behavior, edit `.rulesync` first and run `pnpm rulesync`. Do not patch `.claude`, `.codex`, `.agents`, or `.github` as the durable fix.

## Loopkit

Loopkit is the repo's cross-agent workflow layer. `/spec` writes the goal contract before implementation, `/verify` runs adversarial verification before completion claims, and the `verifier` subagent reviews diffs against the goal. The session-start hook loads `using-loopkit` where the host supports it and stays Codex-safe where it does not.

## Commands

- `pnpm dev` starts the local dev server.
- `pnpm build` builds the production site.
- `pnpm check` runs the configured project checks.
- `pnpm astro check` runs Astro type/content checks.
- `pnpm markdown:check` runs rumdl against Markdown and MDX, including `.rulesync`.
- `python3 scripts/audit-links.py` checks local links and fragments after a build.
- `pnpm rulesync` regenerates tool-specific agent files from `.rulesync`.

## Conventions

- Read files before editing them.
- Match the existing style in the area being changed.
- Keep each change focused on one purpose.
- Do not rewrite unrelated content while fixing a local issue.
- Treat generated tool outputs as disposable. Source changes belong in `.rulesync`.

Keep this overview short. It is loaded into agent context, so stale or generic guidance is expensive.
