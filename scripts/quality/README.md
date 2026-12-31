# Site quality

After a production build, run `pnpm quality:static` to check internal links, fragments, generated workflow parity and byte budgets. The script reports gzip estimates for HTML, CSS and JavaScript. It measures downloaded model and runtime files on disk. These are build limits, not network timings.

The Site quality workflow runs independently of Pages on each pull request and push to main. CI compares four views against the previous push or the pull request base, using the same browser for each pair. A manual run checks the current build alone. Run `pnpm quality:browser --list` to inspect the matrix without starting browsers.

Download the site-quality artifact to compare before and current PNGs. A warning means over 5% of viewport pixels changed by more than 95 combined RGB levels. Check any large change by eye, especially around moving artwork. The accessibility JSON identifies affected elements. New serious or critical violations by rule, horizontal overflow, eager model requests and failed interaction checks fail the browser job. Each page gets up to 4 million canvas pixels and 512 KiB of initially loaded external JavaScript measured after decoding. Third-party requests and service workers are blocked in screenshot comparisons. Separate journey checks use fixture weather and verify offline navigation in Chromium.

## Real phones before release

Playwright emulates the viewport and touch in Chromium and WebKit. On a physical iPhone in Safari and Android phone in Chrome, use the HTTPS preview or published site and record the OS, browser version and any failures.

1. Open the home page on mobile data. Check the menu in portrait and landscape at large text size. Try both light and dark themes, then reload.
2. Navigate with VoiceOver or TalkBack. Activate a gallery frame and reopen the passport. Confirm the stamp remains after closing the tab.
3. In the guitar lab, play a string over a loop. Switch apps, return and restart. Test a denied microphone prompt, then retry with access.
4. Train a sample project, save and reopen it. Watch for heat or unexpected tab reloads. Confirm the main navigation remains responsive.
5. Install the site when supported. Open a previously read article offline, reconnect and verify a fresh visit picks up the latest release.
