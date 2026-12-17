/**
 * Inline clock as the final flex item in a host row or process-group header.
 * The host's title/summary items retain their existing ellipsis rules; the
 * clock never wraps, shrinks, or takes pointer input from the header. The
 * group header must fill its row for the auto margin to reach the right edge.
 */
export const ROW_TIME_STYLE_TEXT = [
  'button[data-process-activity][data-dsh-row-time] {',
  '  width: 100%;',
  '}',
  '[data-dsh-row-time]::after {',
  '  content: attr(data-dsh-row-time);',
  '  flex: none;',
  '  margin-left: auto;',
  '  padding-left: 12px;',
  '  color: inherit;',
  '  font-family: inherit;',
  '  font-size: var(--dsh-content-font-size-secondary, 13px);',
  '  font-weight: 400;',
  '  font-variant-numeric: tabular-nums;',
  '  letter-spacing: 0.02em;',
  '  line-height: calc(24px + var(--dsh-content-font-delta, 0px));',
  '  white-space: nowrap;',
  '  pointer-events: none;',
  '  user-select: none;',
  '}',
].join('\n')
