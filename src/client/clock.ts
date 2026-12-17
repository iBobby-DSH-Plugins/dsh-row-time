/** Format an epoch-ms value as a 24-hour local clock with seconds. */
export function formatLocalClock(time: number): string {
  const date = new Date(time)
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${hour}:${minute}:${second}`
}

/**
 * Format the first and last recorded timestamp of a process group. A single
 * distinct clock value stays a single clock; each side always uses local
 * `HH:mm:ss`, including when the range crosses midnight. The range never
 * carries a date.
 */
export function formatGroupTimeRange(times: Iterable<number>): string | undefined {
  let first: number | undefined
  let last: number | undefined
  for (const time of times) {
    if (!Number.isFinite(time) || time <= 0) continue
    if (first === undefined || time < first) first = time
    if (last === undefined || time > last) last = time
  }
  if (first === undefined || last === undefined) return undefined
  const start = formatLocalClock(first)
  const end = formatLocalClock(last)
  return start === end ? start : `${start}-${end}`
}
