---
name: design-system
description: Make frontend output look intentional, not AI-generated. Use for any UI work - components, pages, layouts.
when_to_use: 'building UI, a component, a page, "make this look good"'
targets: ["*"]
---

# Design System

## Jeremy’s personal site

Start with what someone came to do. Put Jeremy’s name, work and interests first on the home page. Let the village reward exploration. Keep Writing, Model lab, About and Contact reachable from plain navigation even if the artwork fails.

- Reuse the field-notes styles, type variables and shared controls. Set short display titles in condensed Anton with the existing tilt. Use the sans face for reading and monospace for code or measurements. Skip numbered page badges.
- Pair warm paper and ink with orange actions. Match the Denver day or night and seasonal palette. Check focus rings, links and form errors in both modes. Pixel art, imperfect edges and subtle grain belong around the content.
- Give each view one main action. Use pill buttons, aligned labels and a visible selected state in the shared combobox. Reserve navigation arrows for external destinations. Keep keyboard order logical and native editing keys intact.
- Check at 320 CSS pixels, wide desktop and increased text size. Let labels wrap, keep editable single lines scrollable and ellipsize clipped values. Bound textarea heights and allow only vertical resizing.
- Animate scene transitions and give immediate feedback. Stop expensive work offscreen, avoid layout reads inside drawing loops and leave scrolling under visitor control.
- Name lessons by what visitors do. Describe the input, show an example, explain training or prediction, then suggest one thing to change. Explain Noul as a yes or no decision. Keep implementation names in source and credits.
- Load models on demand. Test WebGPU, CPU via WebAssembly and the available fallback or recovery path. Keep samples local. Check the analytics event list in DESIGN.md before changing a journey.
- Before shipping, check keyboard and touch, both themes, long inputs, direct project links, loading and failure states. Build and audit links. Measure actual bytes or timings before describing a performance gain.
