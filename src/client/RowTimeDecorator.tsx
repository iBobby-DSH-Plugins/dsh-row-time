import * as React from 'react'
import { formatGroupTimeRange, formatLocalClock } from './clock'
import { findGroupTimeHost, findRowTimeHosts, groupMemberTimes } from './row-time-targets'
import { ROW_TIME_STYLE_TEXT } from './row-time-style'
import { rowTimeRegistry, type RowTimes } from './times-registry'

/**
 * Root-scoped, headless decorator. It reads timestamp maps by (session, node
 * key) and marks the host row or process-group header with a data attribute;
 * CSS owns the visual clock and layout. No scroll listener, rAF loop, geometry
 * measurement, or overlay position is involved: the pseudo-element is a
 * native child of the row and scrolls with it.
 */
export function RowTimeDecorator(): React.ReactElement {
  const version = React.useSyncExternalStore(rowTimeRegistry.subscribe, rowTimeRegistry.getSnapshot)
  const decoratedRef = React.useRef<Set<HTMLElement>>(new Set())
  const synchronizeRef = React.useRef<() => void>(() => {})

  React.useLayoutEffect(() => {
    const decorated = decoratedRef.current
    let disposed = false

    const synchronize = (): void => {
      if (disposed) return
      const next = new Set<HTMLElement>()
      const sessionTimes = new Map<string, RowTimes>()
      for (const row of document.querySelectorAll<HTMLElement>('[data-chat-node-key]')) {
        const key = row.getAttribute('data-chat-node-key')
        const kind = row.getAttribute('data-chat-flow-kind')
        if (key === null || kind === null) continue
        const sessionId = row.closest<HTMLElement>('[data-conversation-session]')?.getAttribute('data-conversation-session')
        if (sessionId === null || sessionId === undefined) continue
        let times = sessionTimes.get(sessionId)
        if (times === undefined) {
          times = rowTimeRegistry.timesFor(sessionId)
          sessionTimes.set(sessionId, times)
        }
        const time = times.get(key)
        if (time === undefined) continue
        const clock = formatLocalClock(time)
        for (const host of findRowTimeHosts(row, kind)) {
          if (host.getAttribute('data-dsh-row-time') !== clock) host.setAttribute('data-dsh-row-time', clock)
          next.add(host)
        }
      }
      for (const group of document.querySelectorAll<HTMLElement>('[data-chat-group-key]')) {
        const host = findGroupTimeHost(group)
        if (host === undefined) continue
        const sessionId = group.closest<HTMLElement>('[data-conversation-session]')?.getAttribute('data-conversation-session')
        if (sessionId === null || sessionId === undefined) continue
        let times = sessionTimes.get(sessionId)
        if (times === undefined) {
          times = rowTimeRegistry.timesFor(sessionId)
          sessionTimes.set(sessionId, times)
        }
        const range = formatGroupTimeRange(groupMemberTimes(group, times))
        if (range === undefined) continue
        if (host.getAttribute('data-dsh-row-time') !== range) host.setAttribute('data-dsh-row-time', range)
        next.add(host)
      }
      for (const host of decorated) {
        if (!next.has(host)) host.removeAttribute('data-dsh-row-time')
      }
      decorated.clear()
      for (const host of next) decorated.add(host)
    }

    synchronizeRef.current = synchronize
    const observer = new MutationObserver(() => { synchronize() })
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-chat-node-key', 'data-chat-flow-kind', 'data-chat-group-key'],
    })
    synchronize()
    return () => {
      disposed = true
      observer.disconnect()
      for (const host of decorated) host.removeAttribute('data-dsh-row-time')
      decorated.clear()
      if (synchronizeRef.current === synchronize) synchronizeRef.current = () => {}
    }
  }, [])

  React.useLayoutEffect(() => { synchronizeRef.current() }, [version])

  return <style data-dsh-row-time-style="">{ROW_TIME_STYLE_TEXT}</style>
}
