import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import vm from 'node:vm'

import { formatGroupTimeRange, formatLocalClock } from '../src/client/clock.ts'
import { ROW_TIME_STYLE_TEXT } from '../src/client/row-time-style.ts'
import { findGroupTimeHost, findRowTimeHosts, groupMemberTimes } from '../src/client/row-time-targets.ts'
import { extractRowTimes, timeOfChatNode } from '../src/client/times.ts'
import { RowTimeRegistry } from '../src/client/times-registry.ts'

const requireFromHere = createRequire(import.meta.url)

function node(key, kind, data) {
  return { key, kind, data }
}

test('clock formatter uses a zero-padded 24-hour local clock', () => {
  const sample = new Date(2026, 11, 15, 21, 5, 7, 321).getTime()
  assert.equal(formatLocalClock(sample), '21:05:07')
})

test('clock formatter follows the process local time zone rather than UTC', () => {
  const moduleUrl = new URL('../src/client/clock.ts', import.meta.url).href
  const script = `import { formatLocalClock } from ${JSON.stringify(moduleUrl)}; process.stdout.write(formatLocalClock(Date.UTC(2026, 11, 15, 13, 5, 7)))`
  const shanghai = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, TZ: 'Asia/Shanghai' }, encoding: 'utf8',
  })
  const utc = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, TZ: 'UTC' }, encoding: 'utf8',
  })
  assert.equal(shanghai, '21:05:07')
  assert.equal(utc, '13:05:07')
})

test('tool rows use call start time with result-time fallback only', () => {
  const preparing = node('tool-a', 'tool-call', { root: { phase: 'preparing', time: 1000 } })
  const running = node('tool-b', 'tool-call', { root: { phase: 'start', time: 1100 } })
  const settled = node('tool-c', 'tool-call', {
    root: { kind: 'tool-result', time: 1300, callTime: 1200, content: [], subCalls: [] },
  })
  const windowCut = node('tool-d', 'tool-call', {
    root: { kind: 'tool-result', time: 1400, callTime: null, content: [], subCalls: [] },
  })
  assert.equal(timeOfChatNode(preparing), 1000)
  assert.equal(timeOfChatNode(running), 1100)
  assert.equal(timeOfChatNode(settled), 1200)
  assert.equal(timeOfChatNode(windowCut), 1400)
})

test('only assistant steps with non-blank reasoning get a thinking timestamp', () => {
  const thought = node('assistant-1', 'assistant-step', {
    time: 2000,
    blocks: [{ kind: 'reasoning', text: 'Consider this' }, { kind: 'text', text: 'Answer' }],
  })
  const answer = node('assistant-2', 'assistant-step', {
    time: 2500,
    blocks: [{ kind: 'text', text: 'Answer only' }],
  })
  const blank = node('assistant-3', 'assistant-step', {
    time: 2600,
    blocks: [{ kind: 'reasoning', text: '   \n  ' }],
  })
  assert.equal(timeOfChatNode(thought), 2000)
  assert.equal(timeOfChatNode(answer), undefined)
  assert.equal(timeOfChatNode(blank), undefined)
})

test('context, command, compaction, and retry rows use their event time', () => {
  assert.equal(timeOfChatNode(node('ctx', 'context', { time: 3000 })), 3000)
  assert.equal(timeOfChatNode(node('cmd', 'command', { time: 3200 })), 3200)
  assert.equal(timeOfChatNode(node('comp', 'compaction', { kind: 'compaction', time: 3600 })), 3600)
  assert.equal(timeOfChatNode(node('progress', 'compaction', { kind: 'compaction-progress', status: 'running' })), undefined)
  assert.equal(timeOfChatNode(node('manual', 'manual-compaction', { command: { time: 3700 } })), 3700)
  assert.equal(timeOfChatNode(node('retry', 'model-retry', {
    attempts: [{ time: 3800 }, { time: 3850 }], current: { time: 3900 },
  })), 3800)
})

test('rows outside the single-line set and unusable epoch values stay unlabelled', () => {
  for (const kind of ['user', 'steering', 'assistant-step', 'system-prompt', 'turn-tail', 'turn-process', 'inherited-history', 'turn-trigger', 'turn-error', 'turn-max-tokens', 'unknown']) {
    assert.equal(timeOfChatNode(node(kind, kind, { time: 4000, blocks: [] })), undefined, kind)
  }
  for (const value of [undefined, null, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(timeOfChatNode(node(String(value), 'context', { time: value })), undefined, String(value))
  }
})

test('inline clock style stays in the row flex flow and truncates the existing copy', () => {
  assert.match(ROW_TIME_STYLE_TEXT, /content: attr\(data-dsh-row-time\);/)
  assert.match(ROW_TIME_STYLE_TEXT, /margin-left: auto;/)
  assert.match(ROW_TIME_STYLE_TEXT, /flex: none;/)
  assert.match(ROW_TIME_STYLE_TEXT, /font-variant-numeric: tabular-nums;/)
  assert.match(ROW_TIME_STYLE_TEXT, /pointer-events: none;/)
  assert.ok(ROW_TIME_STYLE_TEXT.includes('button[data-process-activity][data-dsh-row-time]'))
  assert.ok(ROW_TIME_STYLE_TEXT.includes('width: 100%;'))
})

test('the host ::after is the only generated-content box, so inner text stays free for other decorators', () => {
  // dsh-statusbar-config draws the compaction label in the shipped summary span.
  // Reaching into a host's child from here would take that box over again.
  const owners = [...ROW_TIME_STYLE_TEXT.matchAll(/([^{}]+)::(?:after|before)\s*\{/g)].map(match => match[1].trim())
  assert.deepEqual(owners, ['[data-dsh-row-time]'])
})

function fakeNode({ disclosure, thinks = [], compaction = null }) {
  return {
    querySelector(selector) {
      if (selector === '[data-disclosure-row]') return disclosure ?? null
      if (selector === '[data-compaction-seq]') return compaction
      return null
    },
    querySelectorAll(selector) {
      if (selector !== '[data-variant="think"]') return []
      return thinks.map(host => ({ querySelector: inner => inner === '[data-disclosure-row]' ? host : null }))
    },
  }
}

test('inline hosts follow each node kind and both compaction shapes', () => {
  const first = { id: 'first' }
  const second = { id: 'second' }
  const compaction = { id: 'compaction' }
  for (const kind of ['context', 'command', 'model-retry', 'tool-call']) {
    assert.deepEqual(findRowTimeHosts(fakeNode({ disclosure: first, compaction }), kind), [first], kind)
  }
  assert.deepEqual(findRowTimeHosts(fakeNode({ disclosure: first, thinks: [first, second] }), 'assistant-step'), [first, second])
  assert.deepEqual(findRowTimeHosts(fakeNode({ disclosure: first, compaction }), 'compaction'), [compaction])
  assert.deepEqual(findRowTimeHosts(fakeNode({ disclosure: first, compaction }), 'manual-compaction'), [compaction])
  assert.deepEqual(findRowTimeHosts(fakeNode({ disclosure: first }), 'manual-compaction'), [first])
  assert.deepEqual(findRowTimeHosts(fakeNode({ disclosure: first }), 'user'), [])
  assert.deepEqual(findRowTimeHosts(fakeNode({}), 'context'), [])
})

test('process-group clocks span first to last time without adding dates', () => {
  const first = new Date(2026, 11, 15, 21, 52, 39).getTime()
  const last = new Date(2026, 11, 15, 21, 53, 5).getTime()
  const beforeMidnight = new Date(2026, 11, 15, 23, 59, 50).getTime()
  const afterMidnight = new Date(2026, 11, 16, 0, 0, 10).getTime()
  assert.equal(formatGroupTimeRange([]), undefined)
  assert.equal(formatGroupTimeRange([Number.NaN, 0, -1, Infinity]), undefined)
  assert.equal(formatGroupTimeRange([first]), '21:52:39')
  assert.equal(formatGroupTimeRange([last, first]), '21:52:39-21:53:05')
  assert.equal(formatGroupTimeRange([afterMidnight, beforeMidnight]), '23:59:50-00:00:10')
})

test('process-group target uses the group-owned activity button and only its own member rows', () => {
  const group = {}
  const activity = { closest: selector => selector === '[data-chat-group-key]' ? group : null }
  group.querySelector = selector => selector === 'button[data-process-activity]' ? activity : null
  assert.equal(findGroupTimeHost(group), activity)
  const foreignActivity = { closest: () => ({}) }
  assert.equal(findGroupTimeHost({ querySelector: () => foreignActivity }), undefined)

  const member = (key, owner) => ({
    getAttribute: name => name === 'data-chat-node-key' ? key : null,
    closest: selector => selector === '[data-chat-group-key]' ? owner : null,
  })
  const ownFirst = member('a', group)
  const ownSecond = member('b', group)
  const nested = member('c', {})
  group.querySelectorAll = selector => selector === '[data-chat-node-key]' ? [ownFirst, nested, ownSecond] : []
  assert.deepEqual(groupMemberTimes(group, new Map([['a', 10], ['b', 30], ['c', 20]])), [10, 30])
  assert.deepEqual(groupMemberTimes(group, new Map([['a', 10]])), [10])
})

test('extractRowTimes keys usable timestamps by stable Chat node key', () => {
  const nodes = [
    node('one', 'context', { time: 5000 }),
    node('two', 'assistant-step', { time: 5100, blocks: [{ kind: 'reasoning', text: 'x' }] }),
    node('three', 'user', { time: 5200 }),
    node('four', 'tool-call', { root: { kind: 'tool-result', time: 5500, callTime: 5300 } }),
  ]
  const times = extractRowTimes(nodes)
  assert.deepEqual([...times], [['one', 5000], ['two', 5100], ['four', 5300]])
})

test('registry publishes, deduplicates, aggregates, scopes sessions, and releases cleanly', () => {
  const registry = new RowTimeRegistry()
  let changes = 0
  const unsubscribe = registry.subscribe(() => { changes++ })
  registry.publish(1, 's1', new Map([['a', 10]]))
  assert.equal(changes, 1)
  assert.deepEqual([...registry.timesFor('s1')], [['a', 10]])
  registry.publish(1, 's1', new Map([['a', 10]]))
  assert.equal(changes, 1, 'an equivalent map does not notify')
  registry.publish(2, 's1', new Map([['b', 20]]))
  assert.equal(changes, 2)
  assert.deepEqual([...registry.timesFor('s1')], [['a', 10], ['b', 20]])
  registry.publish(2, 's1', new Map([['a', 30], ['b', 20]]))
  assert.equal(registry.timesFor('s1').get('a'), 30, 'the latest contribution for a key wins')
  registry.publish(3, 's2', new Map([['a', 99]]))
  assert.equal(registry.timesFor('s1').get('a'), 30, 'sessions do not share keys')
  assert.equal(registry.timesFor('s2').get('a'), 99)
  registry.release(2)
  assert.equal(registry.timesFor('s1').get('b'), undefined)
  assert.equal(registry.timesFor('s1').get('a'), 10)
  registry.release(2)
  const beforeMissing = changes
  registry.release(999)
  assert.equal(changes, beforeMissing, 'releasing an absent token is silent')
  unsubscribe()
  const beforeUnsubscribed = changes
  registry.publish(1, 's1', new Map([['a', 11]]))
  assert.equal(changes, beforeUnsubscribed, 'unsubscribe removes the listener')
  registry.release(1)
  assert.equal(registry.timesFor('s1').size, 0)
})

function loadClientBundle() {
  const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
  let registration
  vm.runInNewContext(source, {
    window: { __ModuleLoader__: { load(value) { registration = value } } },
  })
  assert.ok(registration, 'bundle registers with the DSH module loader')
  const react = requireFromHere('react')
  const jsxRuntime = requireFromHere('react/jsx-runtime')
  const client = registration.factory((specifier) => {
    if (specifier === 'react') return react
    if (specifier === 'react/jsx-runtime') return jsxRuntime
    throw new Error('unexpected external module: ' + specifier)
  })
  return { registration, client }
}

test('compiled Client factory registers the inline decorator and session probe with DSH slots', () => {
  const { registration, client } = loadClientBundle()
  assert.equal(registration.id, 'dsh-row-time')
  assert.deepEqual(Array.from(client.inject), ['slots'])
  assert.equal(typeof client.apply, 'function')

  const injected = []
  const registrations = []
  const ctx = {
    effect(fn) { return fn() },
    slots: {
      inject(name, callback) { injected.push(name); return callback() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  }
  client.apply(ctx)
  assert.deepEqual(injected.sort(), ['conversation.input.dock', 'shell.overlay'])
  const decorator = registrations.find(entry => entry.options.name === 'shell.overlay')
  const probe = registrations.find(entry => entry.options.name === 'conversation.input.dock')
  assert.ok(decorator && typeof decorator.component === 'function')
  assert.ok(probe && typeof probe.component === 'function')
  assert.equal(decorator.options.id, 'row-time.decorator')
  assert.equal(probe.options.id, 'row-time.probe')
})
