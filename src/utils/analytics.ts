type Props = Record<string, string>
export function milestone(
  project: string,
  detail: unknown,
): [string, Props] | null {
  if (!detail || typeof detail !== 'object' || !('action' in detail))
    return null
  const { action } = detail
  if (
    typeof action !== 'string' ||
    !['start', 'complete', 'error'].includes(action)
  )
    return null
  const data: Props = { project }
  if (
    'engine' in detail &&
    typeof detail.engine === 'string' &&
    ['auto', 'webgpu', 'wasm', 'js'].includes(detail.engine)
  )
    data.engine = detail.engine
  return [`lab-${action}`, data]
}

export function track(name: string, data: Props = {}) {
  const tracker = (
    window as Window & {
      umami?: { track: (name: string, data: Props) => unknown }
    }
  ).umami
  if (!tracker) return
  try {
    void Promise.resolve(tracker.track(name, data)).catch(() => {})
  } catch {
    /* An unavailable tracker must never interrupt an exercise. */
  }
}

export function progress(action: 'start' | 'complete' | 'error') {
  window.dispatchEvent(new CustomEvent('lab-progress', { detail: { action } }))
}

export function projectId(page: string, lesson?: string) {
  if (page !== 'vision') return page
  return lesson &&
    ['banana', 'tilt', 'custom', 'finger', 'gaze', 'paper'].includes(lesson)
    ? lesson
    : 'banana'
}
