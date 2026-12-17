# Implementation and verification

This page owns the implementation contract for `dsh-row-time` on DSH 0.3.0-rc.2. User behavior and installation live in the [README](../README.md).

## Data flow

1. [RowTimesProbe](../src/client/RowTimesProbe.tsx) registers into `conversation.input.dock`. That slot is session-scoped and remains mounted while the Session is open, including when the active Conversation view is not Chat. The probe renders `null`.
2. The probe reads DSH's standard `useChat` selector over `snapshot.nodes.values()`. [times.ts](../src/client/times.ts) reduces those projected Chat nodes to a `Map<nodeKey, epochMs>` for rows with a reliable timestamp. The Map is published to [RowTimeRegistry](../src/client/times-registry.ts) with a per-mount token in a layout effect; unmounting releases that token, so no map outlives its Chat occurrence.
3. [RowTimeDecorator](../src/client/RowTimeDecorator.tsx) registers a headless entry in the root-scoped `shell.overlay` list. It renders one `<style data-dsh-row-time-style>` (text in [row-time-style.ts](../src/client/row-time-style.ts)), subscribes to the registry version with `useSyncExternalStore`, and synchronizes `data-dsh-row-time` attributes in layout effects. Row hosts receive one `HH:mm:ss` value; process-group headers receive a first-to-last range. A document-level `MutationObserver` re-syncs after host rows or groups are inserted or replaced, or a session/node-key/flow-kind/group-key marker changes. It does not observe this plugin's own attribute, so its writes do not retrigger it.
4. Host CSS renders that attribute as `[data-dsh-row-time]::after`. The pseudo-element is the final `flex: none; margin-left: auto` item of an existing flex header. The host title/summary flex items already have `min-width: 0` and `text-overflow: ellipsis`; giving the clock its width shrinks them and keeps their own ellipsis. Scrolling, clipping, folding, and occlusion stay native DOM behavior.

No Host state is written. The Host entry in [src/index.ts](../src/index.ts) exports an empty `apply`. No Session event, projection, or storage schema is added.

## Row eligibility and time source

`timeOfChatNode` is the single semantic owner. It returns `undefined` when a row has no reliable time:

| Chat node kind | Local label time |
| --- | --- |
| `tool-call` | The root call's start time. When that call head left the loaded window, the result event time is the fallback. |
| `assistant-step` | Only when at least one reasoning block has non-whitespace text: the step's first visible assistant content time. Answer-only steps stay unlabelled. |
| `context`, `command` | The payload's recorded event time. |
| `compaction` | Only a landed checkpoint (`kind: "compaction"`), using its checkpoint event time. In-progress/ended progress rows have no event time and stay unlabelled. |
| `manual-compaction` | The correlated command's recorded start time. |
| `model-retry` | The first recorded retry attempt's time for the correlated chain. |

User and steering messages, assistant answers, `system-prompt`, `turn-tail`, `turn-process`, inherited history, workflow runs, progress-only rows, terminal turn-error / max-token notices, unknown rows, and `turn-trigger` are intentionally excluded. `turn-trigger` already renders its own clock. The multi-line error/unknown notices do not share the single-line disclosure flex layout; forcing a pseudo-element into them would not produce the requested ellipsis behavior. `formatLocalClock` in [clock.ts](../src/client/clock.ts) formats with the browser's local `Date` fields as zero-padded `HH:mm:ss`. No visible date is added.

### Process-group range

`formatGroupTimeRange` in [clock.ts](../src/client/clock.ts) reduces the timestamp map of a process group's directly-owned member nodes to its earliest and latest recorded `timeOfChatNode` values. It is derived from the same row timestamps, not from an extra event, turn boundary, or Date-based duration. Equal bounds show one clock; differing bounds show `HH:mm:ss-HH:mm:ss` with no date even across midnight. A running group's range extends as new member rows receive timestamps, because the registry version re-syncs the same group header.

## Host DOM contract (DSH 0.3.0-rc.2)

DSH 0.3.0-rc.2 has no slot that appends decoration to the right edge of each Chat row header. Replacing `conversation.chat.flow` or the keyed `conversation.chat.node` renderers would shadow native rows and couple the plugin to every renderer. Instead the decorator marks the host's own existing flex headers and lets CSS-generated content take a real place in their layout.

These markers come from the shipped packages, not another plugin:

| Marker | Owner in DSH 0.3.0-rc.2 | Use |
| --- | --- | --- |
| `data-conversation-session` | `dsh-client-ui-conversation`, `ConversationContent.tsx` | Scope rows to their Session; node keys can repeat across Sessions. |
| `data-chat-node-key` | `dsh-client-ui-chat`, `ChatNodeSeat.tsx` | Match a rendered node to the projected node key and timestamp. |
| `data-chat-flow-kind` | `dsh-client-ui-chat`, `ChatNodeSeat.tsx` | Pick the correct host shape and exclude user/answer rows. |
| `data-variant="think"` | `dsh-client-ui-chat`, `ReasoningRow.tsx` | Anchor an assistant step only to its actual thinking rows. |
| `data-disclosure-row` | `dsh-client-ui-primitives`, `DisclosureRow.tsx` | Target the existing horizontal flex header for tool/context/command/retry/think rows. Its text children own `min-width:0` and ellipsis. |
| `data-compaction-seq` | `dsh-client-ui-chat`, `CompactionItem.tsx` | Target the full-width flex button of a landed compaction header; fall back to a disclosure row for manual commands without a checkpoint. |
| `data-chat-group-key` | `dsh-client-ui-chat`, `ChatGroupSeat.tsx` | Find one combined process group and scope its member node keys; nested group owners are ignored. |
| `button[data-process-activity]` | `dsh-client-ui-chat`, `ChatGroupSeat.tsx` | Target the group header button. The header's title label already has `text-overflow: ellipsis`; its click toggles group expansion. |

`row-time-targets.ts` owns that mapping. `RowTimeDecorator` reads only host identity attributes; the displayed time always comes from the Chat projection through the registry. A newer host must be checked against the same owning files before widening `engines.dsh`; if a native row-decoration slot appears, migrate to it.

### Inline placement and styling

- The style uses `[data-dsh-row-time]::after`: `content: attr(data-dsh-row-time)`, `flex: none`, `margin-left: auto`, `padding-left: 12px`, `white-space: nowrap`, tabular numerals, inherited color, and the secondary content font size/line-height tokens. `pointer-events: none` and `user-select: none` keep the clock out of pointer and text selection; clicking the time still hits the disclosure row underneath.
- `button[data-process-activity][data-dsh-row-time] { width: 100%; }` makes the group header fill its group row so the same `margin-left: auto` places the range at the far right. The host applies ellipsis to the title label when this full-width header gets tight. The full-row button also means clicking blank header space, including the range, toggles the group like the title does.
- No absolute coordinates, scroll/rAF callbacks, `ResizeObserver`, or `document.elementFromPoint` are used. When the transcript scrolls, the pseudo-element is inside the scrolling row, so it moves in the same paint. Folded groups hide it with the row; the composer and other host overlays cover it as they cover the row. Because the clock stays inside the row's right edge, the left width handle is not overlapped.
- The decorator synchronizes on registry version changes and on DOM mutations. It sets only changed attributes, removes the attribute from hosts that are no longer selected, and removes every attribute plus disconnects the observer on unmount. No timer or polling exists. Scrolling produces no plugin work or DOM attribute writes.

### Generated-content ownership

A row-time host has one trailing box: its own `::after`. `content` cannot be shared between rules, and this plugin's `<style>` is rendered in the document body, so against an equally specific rule in a `<head>` stylesheet the clock wins silently. Ownership, not specificity, keeps that from becoming a defect:

- This plugin generates content only through `[data-dsh-row-time]::after`, on the host element itself. It never targets `::after` or `::before` of a host's child; `test/row-time.test.mjs` pins that single rule.
- A decorator that needs text inside a row-time host uses an inner box or its own element. `dsh-statusbar-config` labels a landed compaction with the summarizer call's `输入合计→输出 tokens`. Since its 0.4.1 that label is drawn by the shipped summary span's own `::after` (the span after `span[aria-hidden="true"]:nth-child(3)` inside the `[data-compaction-seq]` button), so the marker shows the label and the clock together. Its 0.4.0 drew the label in the button's `::after`; with both plugins installed the clock took that box and the label disappeared while the shipped summary stayed hidden. That is the defect this contract exists to prevent.
- Do not widen the clock rule to a host's children and do not add a second generated-content rule to make a layout fit; change the host mapping in `row-time-targets.ts` instead.

## Verification

```sh
pnpm install --frozen-lockfile
pnpm build:runtime
pnpm check
```

`pnpm check` runs strict Host/Client typecheck, rebuilds from the candidate source in an isolated copy, runs `node --test test/row-time.test.mjs`, compares the generated `lib/` file set and bytes, packs the candidate, verifies packed resources and source-map links, installs the tarball and a Git checkout into clean projects, and loads both the Host entry and the wrapped Client factory.

The automated tests cover local-clock formatting under different process time zones, tool/assistant/context/command/compaction/retry timestamp sources, invalid or excluded rows, session-scoped registry replacement/merge/release behavior, the inline CSS contract, single generated-content ownership of the host `::after`, host-target selection for every supported shape, process-group range ordering and cross-midnight formatting, direct-member-only group selection, and module-loader registration of both slots. Real browser evidence is recorded in the task archive; re-run in an isolated Web profile after changes to placement or host DOM markers. Desktop runtime testing is tracked separately in the README compatibility statement.

### Isolated Web check (0.3.0-rc.2)

A disposable `web` profile with no account credentials loaded a saved Chat session containing context injections, reasoning, and tool calls.

- At 1440×1000, the collapsed combined group header (`执行了命令，运行了代码，已调用工具`) rendered `21:52:39-21:53:05` and the expanded group had 10 row hosts for 5 context injections, 3 reasoning rows, and 2 tool-call rows: 11 `data-dsh-row-time` hosts total, with no old overlay nodes. All hosts computed `display:flex` and had `scrollWidth === clientWidth`. The group header was exactly as wide as its group (742.39px) with equal right edges, so the range reached the right edge; its accessible snapshot included `21:52:39-21:53:05`. Two existing text runs were clipped with `text-overflow: ellipsis`.
- Shrinking just the group row to 360px kept its header and group edges equal; the title label went from `scrollWidth 238` to `clientWidth 197` with `overflow:hidden; text-overflow:ellipsis; white-space:nowrap`, while the range remained visible. Clicking the range's visible position hit the header button and toggled `aria-expanded` from false to true. Dragging the left width handle changed `--dsh-chat-user-width` to `778.4px`; all 11 attributes remained, the range did not change, and the header still filled the resized group.
- At 1200×720 after expanding, setting `scrollTop` from bottom (263) to top (0) moved the group row from top 240 to 503 while all 11 attributes stayed attached: the inline attributes scroll natively with no plugin scroll handler. The dark-color-scheme context rendered the range in the inherited dark tertiary color on `rgb(21,21,23)`.
- No page or console errors were recorded. Scrolling and layout are native; the browser handles them without plugin JS.

The screenshots, probe scripts, and profile remain in the task archive; no credentials, Desktop profile, or user settings were copied into the test profile beyond the session and its single attachment needed to render it.
