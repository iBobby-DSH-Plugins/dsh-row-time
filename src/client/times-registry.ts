export type RowTimes = ReadonlyMap<string, number>

interface Contribution {
  readonly sessionId: string
  readonly times: RowTimes
}

const EMPTY_TIMES: RowTimes = new Map()

function sameTimes(left: RowTimes, right: RowTimes): boolean {
  if (left === right) return true
  if (left.size !== right.size) return false
  for (const [key, value] of left) {
    if (right.get(key) !== value) return false
  }
  return true
}

/**
 * Session-keyed timestamp maps contributed by mounted Chat occurrences.
 * A probe owns a numeric token; replacing its map is atomic, and releasing
 * the last token for a session leaves no state behind. The version is the
 * external-store snapshot consumed by the root decorator.
 */
export class RowTimeRegistry {
  private readonly contributions = new Map<number, Contribution>()
  private readonly listeners = new Set<() => void>()
  private version = 0

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  readonly getSnapshot = (): number => this.version

  publish(token: number, sessionId: string, times: RowTimes): void {
    const previous = this.contributions.get(token)
    if (previous !== undefined && previous.sessionId === sessionId && sameTimes(previous.times, times)) return
    this.contributions.set(token, { sessionId, times })
    this.notify()
  }

  release(token: number): void {
    if (this.contributions.delete(token)) this.notify()
  }

  timesFor(sessionId: string): RowTimes {
    let only: RowTimes | undefined
    let merged: Map<string, number> | undefined
    for (const contribution of this.contributions.values()) {
      if (contribution.sessionId !== sessionId) continue
      if (only === undefined) {
        only = contribution.times
        continue
      }
      if (merged === undefined) merged = new Map(only)
      for (const [key, time] of contribution.times) merged.set(key, time)
    }
    return merged ?? only ?? EMPTY_TIMES
  }

  private notify(): void {
    this.version += 1
    for (const listener of [...this.listeners]) listener()
  }
}

export const rowTimeRegistry = new RowTimeRegistry()
