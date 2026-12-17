/** Row kinds whose first data-disclosure-row is the single-line target. */
const DISCLOSURE_KINDS = new Set(['tool-call', 'context', 'command', 'model-retry'])

type QueryRoot = Pick<HTMLElement, 'querySelector' | 'querySelectorAll'>

function firstDisclosure(row: QueryRoot): HTMLElement[] {
  const host = row.querySelector<HTMLElement>('[data-disclosure-row]')
  return host === null ? [] : [host]
}

/**
 * Find the exact flex targets for one Chat node. Reasoning targets every
 * thinking disclosure inside an assistant step; tool calls, context rows,
 * commands, and retries target only their first (root) header. A compaction
 * row uses its own full-width flex button when present, and falls back to a
 * disclosure for a manual command without a structured checkpoint.
 */
export function findRowTimeHosts(row: QueryRoot, kind: string): HTMLElement[] {
  if (kind === 'assistant-step') {
    const hosts: HTMLElement[] = []
    for (const think of row.querySelectorAll<HTMLElement>('[data-variant="think"]')) {
      const host = think.querySelector<HTMLElement>('[data-disclosure-row]')
      if (host !== null) hosts.push(host)
    }
    return hosts
  }
  if (DISCLOSURE_KINDS.has(kind)) return firstDisclosure(row)
  if (kind === 'compaction' || kind === 'manual-compaction') {
    const button = row.querySelector<HTMLElement>('[data-compaction-seq]')
    if (button !== null) return [button]
    return firstDisclosure(row)
  }
  return []
}

/**
 * Find the existing flex header button for a process group. ChatGroupSeat
 * tags it `data-process-activity`; the clock style then makes it fill the
 * group row so the same inline pseudo-item can append a right-aligned range.
 */
export function findGroupTimeHost(group: HTMLElement): HTMLElement | undefined {
  const host = group.querySelector<HTMLElement>('button[data-process-activity]')
  if (host === null || host.closest('[data-chat-group-key]') !== group) return undefined
  return host
}

/**
 * Read the timestamps of the node members directly owned by this process
 * group. The returned order is unimportant: the caller reduces them to the
 * group's first and last recorded event time. Nested groups and other DOM
 * descendants do not contribute.
 */
export function groupMemberTimes(group: HTMLElement, times: ReadonlyMap<string, number>): number[] {
  const found: number[] = []
  for (const member of group.querySelectorAll<HTMLElement>('[data-chat-node-key]')) {
    if (member.closest('[data-chat-group-key]') !== group) continue
    const key = member.getAttribute('data-chat-node-key')
    if (key === null) continue
    const time = times.get(key)
    if (time !== undefined) found.push(time)
  }
  return found
}
