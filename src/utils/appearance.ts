// Compare against the saved override, not the currently rendered sky.
export function togglePreference(
  preference: string | undefined,
  choice: string,
) {
  return preference === choice ? 'auto' : choice
}

type Preference = 'theme' | 'season'

const values = {
  theme: ['auto', 'light', 'dark'],
  season: ['auto', 'winter', 'spring', 'summer', 'fall'],
}

function saved(key: Preference) {
  try {
    return (
      localStorage.getItem(key === 'theme' ? 'theme' : 'jl:season') || 'auto'
    )
  } catch {
    return undefined
  }
}

// Only local set-* events are published. A received preference takes a
// separate path so it never writes back to storage or echoes to other tabs.
export function connectAppearance(
  target: EventTarget,
  receive: (key: Preference, choice: string) => void,
) {
  let channel: BroadcastChannel
  try {
    channel = new BroadcastChannel('jl:appearance')
  } catch {
    // Storage events still work in browsers without BroadcastChannel.
    return () => {}
  }
  const send = (event: Event) => {
    const key = event.type === 'set-theme' ? 'theme' : 'season'
    const choice = (event as CustomEvent).detail
    if (values[key].includes(choice))
      channel.postMessage({ key, choice, persisted: saved(key) === choice })
  }
  channel.onmessage = ({ data }) => {
    const { key, choice } = data ?? {}
    if (
      (key === 'theme' || key === 'season') &&
      values[key as Preference].includes(choice)
    ) {
      // Resolve concurrent writes against storage only if the sender saved it.
      receive(key, data.persisted ? (saved(key) ?? choice) : choice)
    }
  }
  target.addEventListener('set-theme', send)
  target.addEventListener('set-season', send)
  return () => {
    target.removeEventListener('set-theme', send)
    target.removeEventListener('set-season', send)
    channel.close()
  }
}
