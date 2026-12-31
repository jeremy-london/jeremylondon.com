// Run before paint. No geolocation, remote calendar, or recurring polling.
;(() => {
  const html = document.documentElement
  const minute = 60_000
  const day = 1440 * minute
  const radians = Math.PI / 180
  const latitude = 39.7392 * radians
  const longitude = -104.9903

  // NOAA solar equations, evaluated near local solar noon.
  // https://gml.noaa.gov/grad/solcalc/solareqns.PDF
  function daylight(midnightUTC) {
    const year = new Date(midnightUTC).getUTCFullYear()
    const start = Date.UTC(year, 0, 1)
    const end = Date.UTC(year + 1, 0, 1)
    const angle = (2 * Math.PI * (midnightUTC - start)) / (end - start)
    const { cos, sin, acos, tan } = Math
    const correction =
      229.18 *
      (0.000075 +
        0.001868 * cos(angle) -
        0.032077 * sin(angle) -
        0.014615 * cos(2 * angle) -
        0.040849 * sin(2 * angle))
    const declination =
      0.006918 -
      0.399912 * cos(angle) +
      0.070257 * sin(angle) -
      0.006758 * cos(2 * angle) +
      0.000907 * sin(2 * angle) -
      0.002697 * cos(3 * angle) +
      0.00148 * sin(3 * angle)
    const hourAngle =
      acos(
        cos(90.833 * radians) / (cos(latitude) * cos(declination)) -
          tan(latitude) * tan(declination),
      ) / radians
    const noon = midnightUTC + (720 - 4 * longitude - correction) * minute
    const halfDay = 4 * hourAngle * minute
    return { sunrise: noon - halfDay, sunset: noon + halfDay }
  }

  let timer
  function render() {
    clearTimeout(timer)
    let theme = html.dataset.themePreference
    if (theme === 'auto') {
      const now = Date.now()
      // Anchor the solar date to Mountain Standard Time throughout the year.
      // Both events are UTC instants, independent of DST and visitor location.
      const today = Math.floor((now - 420 * minute) / day) * day
      const { sunrise, sunset } = daylight(today)
      theme = now >= sunrise && now < sunset ? 'light' : 'dark'
      const next =
        now < sunrise
          ? sunrise
          : now < sunset
            ? sunset
            : daylight(today + day).sunrise
      timer = setTimeout(render, Math.ceil(next - now) + 1)
    }
    if (html.dataset.theme === theme) return
    html.dataset.theme = theme
    html.style.colorScheme = theme
  }

  function select(value) {
    html.dataset.themePreference =
      value === 'light' || value === 'dark' ? value : 'auto'
    render()
  }

  function restore() {
    try {
      select(localStorage.getItem('theme'))
    } catch {
      select(html.dataset.themePreference)
    }
  }

  document.addEventListener('sync-theme', ({ detail }) => {
    if (detail !== html.dataset.themePreference) select(detail)
  })
  document.addEventListener('set-theme', ({ detail }) => {
    select(detail)
    try {
      if (html.dataset.themePreference === 'auto')
        localStorage.removeItem('theme')
      else localStorage.setItem('theme', detail)
    } catch {
      // The live channel can still share the choice.
    }
  })
  window.addEventListener('storage', (event) => {
    if (event.key === 'theme' || event.key === null) restore()
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restore()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render()
  })
  restore()
})()
