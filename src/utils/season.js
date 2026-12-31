// Inlined before first paint so only the active landscape is requested.
;(() => {
  const state = document.documentElement.dataset
  const seasons = ['winter', 'spring', 'summer', 'fall']
  let timer
  let expires = 0
  let auto
  let preference
  try {
    expires = Number(sessionStorage.getItem('jl:season-until'))
    auto = sessionStorage.getItem('jl:auto-season')
    preference = localStorage.getItem('jl:season')
  } catch {
    // Storage can be disabled. Keep the controls usable for this page.
  }
  state.seasonPreference = seasons.includes(preference) ? preference : 'auto'
  function refresh() {
    const now = new Date()
    if (!seasons.includes(auto) || !(expires > now.getTime())) {
      const month = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Denver',
        month: 'numeric',
      }).format(now)
      auto = seasons[Math.floor((Number(month) % 12) / 3)]
      // Meteorological seasons start at Denver midnight. March and December
      // start in MST, June and September in MDT. Use UTC to avoid visitor DST.
      const nextMonth = Math.floor(Number(month) / 3) * 3 + 2
      const hour = nextMonth === 5 || nextMonth === 8 ? 6 : 7
      const year = new Date(now.getTime() - 7 * 3600000).getUTCFullYear()
      expires = Date.UTC(year, nextMonth, 1, hour)
      try {
        sessionStorage.setItem('jl:season-until', String(expires))
        sessionStorage.setItem('jl:auto-season', auto)
      } catch {
        // The next page will recompute the date if the cache is unavailable.
      }
    }
    const previous = state.season
    state.autoSeason = auto
    state.season =
      state.seasonPreference === 'auto' ? auto : state.seasonPreference
    if (previous && previous !== state.season)
      window.dispatchEvent(new Event('season-change'))
    clearTimeout(timer)
    timer = setTimeout(
      refresh,
      Math.min(2_000_000_000, expires - now.getTime()),
    )
  }
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refresh()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
  })
  refresh()
})()
