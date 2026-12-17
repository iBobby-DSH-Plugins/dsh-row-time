import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-chat/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'
import { RowTimeDecorator } from './RowTimeDecorator'
import { RowTimesProbe } from './RowTimesProbe'

/** The only service needed while activating the Client half. */
export const inject = ['slots']

/**
 * Decorate timed Chat headers inline and observe the active Chat snapshot from
 * the session-scoped input dock. No Host state or Session event is written:
 * the projected node data is the sole source.
 */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'row-time.decorator',
    order: 80,
  }, RowTimeDecorator)))
  ctx.effect(() => ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
    name: 'conversation.input.dock',
    id: 'row-time.probe',
    order: 1000,
  }, RowTimesProbe)))
}
