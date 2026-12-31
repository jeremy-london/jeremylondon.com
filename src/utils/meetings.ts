export const meetingPrefix = 'jl:met:'
type Logbook = Pick<Storage, 'getItem' | 'setItem'>
export function firstMeeting(store: Logbook, id: string) {
  const time = Number(store.getItem(meetingPrefix + id))
  return Number.isSafeInteger(time) && time > 0 && time <= 8640000000000000
    ? time
    : null
}
export function remember(store: Logbook, id: string, time = Date.now()) {
  if (firstMeeting(store, id) !== null) return false
  store.setItem(meetingPrefix + id, String(time))
  return true
}
