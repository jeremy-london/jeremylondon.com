// Inlined before first paint so only the active landscape is requested.
;(() => {
  const state = document.documentElement.dataset
  const seasons = ['winter', 'spring', 'summer', 'fall']
  let auto
  let preference
  try {
    auto = sessionStorage.getItem('jl:auto-season')
    preference = localStorage.getItem('jl:season')
  } catch {
    // Storage can be disabled. Keep the controls usable for this page.
  }
  if (!seasons.includes(auto)) {
    const month = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Denver',
      month: 'numeric',
    }).format(new Date())
    auto = seasons[Math.floor((Number(month) % 12) / 3)]
    try {
      sessionStorage.setItem('jl:auto-season', auto)
    } catch {
      // The next page will recompute the date if the cache is unavailable.
    }
  }
  state.autoSeason = auto
  state.seasonPreference = seasons.includes(preference) ? preference : 'auto'
  state.season = state.seasonPreference === 'auto' ? auto : preference
})()
