import type { ChatConversationViewNode, ChatNode } from '@deepseek-ai/dsh-client-ui-chat/client'

/** Accept only real epoch-ms values from projected row data. */
function usableTime(value: number | null | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined
}

/**
 * The local-clock value for one Chat row, when its projected data carries one.
 * A tool row uses its call time; its result time is only a fallback when the
 * call fell outside the loaded history window. A reasoning row starts when its
 * first visible assistant content arrived. Other eligible rows use the event
 * time recorded in their own payload.
 */
export function timeOfChatNode(raw: ChatConversationViewNode): number | undefined {
  const node = raw as ChatNode
  switch (node.kind) {
    case 'tool-call': {
      const root = node.data.root
      return usableTime('kind' in root ? root.callTime ?? root.time : root.time)
    }
    case 'assistant-step': {
      const hasReasoning = node.data.blocks.some(block => block.kind === 'reasoning' && block.text.trim() !== '')
      return hasReasoning ? usableTime(node.data.time) : undefined
    }
    case 'context':
    case 'command':
      return usableTime(node.data.time)
    case 'compaction':
      return node.data.kind === 'compaction' ? usableTime(node.data.time) : undefined
    case 'manual-compaction':
      return usableTime(node.data.command.time)
    case 'model-retry':
      return usableTime(node.data.attempts[0]?.time ?? node.data.current.time)
    default:
      return undefined
  }
}

/**
 * Collect the visible timestamp source for each timed Chat node by its stable
 * node key. Other rows (user messages, answers, action tails, headers, and
 * progress-only rows without a recorded event time) are intentionally absent.
 */
export function extractRowTimes(nodes: readonly ChatConversationViewNode[]): ReadonlyMap<string, number> {
  const times = new Map<string, number>()
  for (const node of nodes) {
    const time = timeOfChatNode(node)
    if (time !== undefined) times.set(node.key, time)
  }
  return times
}
