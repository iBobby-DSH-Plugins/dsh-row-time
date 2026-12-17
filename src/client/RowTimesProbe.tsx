import * as React from 'react'
import type { ChatConversationViewNode, ChatSnapshot } from '@deepseek-ai/dsh-client-ui-chat/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { extractRowTimes } from './times'
import { rowTimeRegistry } from './times-registry'

let nextProbeToken = 0

type ProbeProps = Pick<PropsRuntime<'conversation.input.dock'>, 'sessionId' | 'useChat'>

/**
 * Headless session-scoped source. It lives in the conversation's input dock
 * (mounted for the whole session, including non-Chat views), reads the Chat
 * snapshot through DSH's standard hook, and publishes only its session's maps.
 */
export function RowTimesProbe({ sessionId, useChat }: ProbeProps): null {
  const nodes = useChat((snapshot: ChatSnapshot) => snapshot.nodes.values()) as readonly ChatConversationViewNode[]
  const times = React.useMemo(() => extractRowTimes(nodes), [nodes])
  const tokenRef = React.useRef<number | null>(null)
  if (tokenRef.current === null) tokenRef.current = ++nextProbeToken
  const token = tokenRef.current

  React.useLayoutEffect(() => {
    rowTimeRegistry.publish(token, sessionId, times)
  }, [token, sessionId, times])
  React.useLayoutEffect(() => () => { rowTimeRegistry.release(token) }, [token])
  return null
}
