window.__ModuleLoader__.load({
	id: "dsh-row-time",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let react = require("react");
		react = __toESM(react, 1);
		let react_jsx_runtime = require("react/jsx-runtime");
		// src/client/clock.ts
		/** Format an epoch-ms value as a 24-hour local clock with seconds. */
		function formatLocalClock(time) {
			const date = new Date(time);
			return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;
		}
		/**
		* Format the first and last recorded timestamp of a process group. A single
		* distinct clock value stays a single clock; each side always uses local
		* `HH:mm:ss`, including when the range crosses midnight. The range never
		* carries a date.
		*/
		function formatGroupTimeRange(times) {
			let first;
			let last;
			for (const time of times) {
				if (!Number.isFinite(time) || time <= 0) continue;
				if (first === void 0 || time < first) first = time;
				if (last === void 0 || time > last) last = time;
			}
			if (first === void 0 || last === void 0) return void 0;
			const start = formatLocalClock(first);
			const end = formatLocalClock(last);
			return start === end ? start : `${start}-${end}`;
		}
		// src/client/row-time-targets.ts
		/** Row kinds whose first data-disclosure-row is the single-line target. */
		const DISCLOSURE_KINDS = /* @__PURE__ */ new Set([
			"tool-call",
			"context",
			"command",
			"model-retry"
		]);
		function firstDisclosure(row) {
			const host = row.querySelector("[data-disclosure-row]");
			return host === null ? [] : [host];
		}
		/**
		* Find the exact flex targets for one Chat node. Reasoning targets every
		* thinking disclosure inside an assistant step; tool calls, context rows,
		* commands, and retries target only their first (root) header. A compaction
		* row uses its own full-width flex button when present, and falls back to a
		* disclosure for a manual command without a structured checkpoint.
		*/
		function findRowTimeHosts(row, kind) {
			if (kind === "assistant-step") {
				const hosts = [];
				for (const think of row.querySelectorAll("[data-variant=\"think\"]")) {
					const host = think.querySelector("[data-disclosure-row]");
					if (host !== null) hosts.push(host);
				}
				return hosts;
			}
			if (DISCLOSURE_KINDS.has(kind)) return firstDisclosure(row);
			if (kind === "compaction" || kind === "manual-compaction") {
				const button = row.querySelector("[data-compaction-seq]");
				if (button !== null) return [button];
				return firstDisclosure(row);
			}
			return [];
		}
		/**
		* Find the existing flex header button for a process group. ChatGroupSeat
		* tags it `data-process-activity`; the clock style then makes it fill the
		* group row so the same inline pseudo-item can append a right-aligned range.
		*/
		function findGroupTimeHost(group) {
			const host = group.querySelector("button[data-process-activity]");
			if (host === null || host.closest("[data-chat-group-key]") !== group) return void 0;
			return host;
		}
		/**
		* Read the timestamps of the node members directly owned by this process
		* group. The returned order is unimportant: the caller reduces them to the
		* group's first and last recorded event time. Nested groups and other DOM
		* descendants do not contribute.
		*/
		function groupMemberTimes(group, times) {
			const found = [];
			for (const member of group.querySelectorAll("[data-chat-node-key]")) {
				if (member.closest("[data-chat-group-key]") !== group) continue;
				const key = member.getAttribute("data-chat-node-key");
				if (key === null) continue;
				const time = times.get(key);
				if (time !== void 0) found.push(time);
			}
			return found;
		}
		// src/client/row-time-style.ts
		/**
		* Inline clock as the final flex item in a host row or process-group header.
		* The host's title/summary items retain their existing ellipsis rules; the
		* clock never wraps, shrinks, or takes pointer input from the header. The
		* group header must fill its row for the auto margin to reach the right edge.
		*/
		const ROW_TIME_STYLE_TEXT = [
			"button[data-process-activity][data-dsh-row-time] {",
			"  width: 100%;",
			"}",
			"[data-dsh-row-time]::after {",
			"  content: attr(data-dsh-row-time);",
			"  flex: none;",
			"  margin-left: auto;",
			"  padding-left: 12px;",
			"  color: inherit;",
			"  font-family: inherit;",
			"  font-size: var(--dsh-content-font-size-secondary, 13px);",
			"  font-weight: 400;",
			"  font-variant-numeric: tabular-nums;",
			"  letter-spacing: 0.02em;",
			"  line-height: calc(24px + var(--dsh-content-font-delta, 0px));",
			"  white-space: nowrap;",
			"  pointer-events: none;",
			"  user-select: none;",
			"}"
		].join("\n");
		// src/client/times-registry.ts
		const EMPTY_TIMES = /* @__PURE__ */ new Map();
		function sameTimes(left, right) {
			if (left === right) return true;
			if (left.size !== right.size) return false;
			for (const [key, value] of left) if (right.get(key) !== value) return false;
			return true;
		}
		/**
		* Session-keyed timestamp maps contributed by mounted Chat occurrences.
		* A probe owns a numeric token; replacing its map is atomic, and releasing
		* the last token for a session leaves no state behind. The version is the
		* external-store snapshot consumed by the root decorator.
		*/
		var RowTimeRegistry = class {
			contributions = /* @__PURE__ */ new Map();
			listeners = /* @__PURE__ */ new Set();
			version = 0;
			subscribe = (listener) => {
				this.listeners.add(listener);
				return () => {
					this.listeners.delete(listener);
				};
			};
			getSnapshot = () => this.version;
			publish(token, sessionId, times) {
				const previous = this.contributions.get(token);
				if (previous !== void 0 && previous.sessionId === sessionId && sameTimes(previous.times, times)) return;
				this.contributions.set(token, {
					sessionId,
					times
				});
				this.notify();
			}
			release(token) {
				if (this.contributions.delete(token)) this.notify();
			}
			timesFor(sessionId) {
				let only;
				let merged;
				for (const contribution of this.contributions.values()) {
					if (contribution.sessionId !== sessionId) continue;
					if (only === void 0) {
						only = contribution.times;
						continue;
					}
					if (merged === void 0) merged = new Map(only);
					for (const [key, time] of contribution.times) merged.set(key, time);
				}
				return merged ?? only ?? EMPTY_TIMES;
			}
			notify() {
				this.version += 1;
				for (const listener of [...this.listeners]) listener();
			}
		};
		const rowTimeRegistry = new RowTimeRegistry();
		// src/client/RowTimeDecorator.tsx
		/**
		* Root-scoped, headless decorator. It reads timestamp maps by (session, node
		* key) and marks the host row or process-group header with a data attribute;
		* CSS owns the visual clock and layout. No scroll listener, rAF loop, geometry
		* measurement, or overlay position is involved: the pseudo-element is a
		* native child of the row and scrolls with it.
		*/
		function RowTimeDecorator() {
			const version = react.useSyncExternalStore(rowTimeRegistry.subscribe, rowTimeRegistry.getSnapshot);
			const decoratedRef = react.useRef(/* @__PURE__ */ new Set());
			const synchronizeRef = react.useRef(() => {});
			react.useLayoutEffect(() => {
				const decorated = decoratedRef.current;
				let disposed = false;
				const synchronize = () => {
					if (disposed) return;
					const next = /* @__PURE__ */ new Set();
					const sessionTimes = /* @__PURE__ */ new Map();
					for (const row of document.querySelectorAll("[data-chat-node-key]")) {
						const key = row.getAttribute("data-chat-node-key");
						const kind = row.getAttribute("data-chat-flow-kind");
						if (key === null || kind === null) continue;
						const sessionId = row.closest("[data-conversation-session]")?.getAttribute("data-conversation-session");
						if (sessionId === null || sessionId === void 0) continue;
						let times = sessionTimes.get(sessionId);
						if (times === void 0) {
							times = rowTimeRegistry.timesFor(sessionId);
							sessionTimes.set(sessionId, times);
						}
						const time = times.get(key);
						if (time === void 0) continue;
						const clock = formatLocalClock(time);
						for (const host of findRowTimeHosts(row, kind)) {
							if (host.getAttribute("data-dsh-row-time") !== clock) host.setAttribute("data-dsh-row-time", clock);
							next.add(host);
						}
					}
					for (const group of document.querySelectorAll("[data-chat-group-key]")) {
						const host = findGroupTimeHost(group);
						if (host === void 0) continue;
						const sessionId = group.closest("[data-conversation-session]")?.getAttribute("data-conversation-session");
						if (sessionId === null || sessionId === void 0) continue;
						let times = sessionTimes.get(sessionId);
						if (times === void 0) {
							times = rowTimeRegistry.timesFor(sessionId);
							sessionTimes.set(sessionId, times);
						}
						const range = formatGroupTimeRange(groupMemberTimes(group, times));
						if (range === void 0) continue;
						if (host.getAttribute("data-dsh-row-time") !== range) host.setAttribute("data-dsh-row-time", range);
						next.add(host);
					}
					for (const host of decorated) if (!next.has(host)) host.removeAttribute("data-dsh-row-time");
					decorated.clear();
					for (const host of next) decorated.add(host);
				};
				synchronizeRef.current = synchronize;
				const observer = new MutationObserver(() => {
					synchronize();
				});
				observer.observe(document.body, {
					childList: true,
					subtree: true,
					attributes: true,
					attributeFilter: [
						"data-chat-node-key",
						"data-chat-flow-kind",
						"data-chat-group-key"
					]
				});
				synchronize();
				return () => {
					disposed = true;
					observer.disconnect();
					for (const host of decorated) host.removeAttribute("data-dsh-row-time");
					decorated.clear();
					if (synchronizeRef.current === synchronize) synchronizeRef.current = () => {};
				};
			}, []);
			react.useLayoutEffect(() => {
				synchronizeRef.current();
			}, [version]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("style", {
				"data-dsh-row-time-style": "",
				children: ROW_TIME_STYLE_TEXT
			});
		}
		// src/client/times.ts
		/** Accept only real epoch-ms values from projected row data. */
		function usableTime(value) {
			return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : void 0;
		}
		/**
		* The local-clock value for one Chat row, when its projected data carries one.
		* A tool row uses its call time; its result time is only a fallback when the
		* call fell outside the loaded history window. A reasoning row starts when its
		* first visible assistant content arrived. Other eligible rows use the event
		* time recorded in their own payload.
		*/
		function timeOfChatNode(raw) {
			const node = raw;
			switch (node.kind) {
				case "tool-call": {
					const root = node.data.root;
					return usableTime("kind" in root ? root.callTime ?? root.time : root.time);
				}
				case "assistant-step": return node.data.blocks.some((block) => block.kind === "reasoning" && block.text.trim() !== "") ? usableTime(node.data.time) : void 0;
				case "context":
				case "command": return usableTime(node.data.time);
				case "compaction": return node.data.kind === "compaction" ? usableTime(node.data.time) : void 0;
				case "manual-compaction": return usableTime(node.data.command.time);
				case "model-retry": return usableTime(node.data.attempts[0]?.time ?? node.data.current.time);
				default: return;
			}
		}
		/**
		* Collect the visible timestamp source for each timed Chat node by its stable
		* node key. Other rows (user messages, answers, action tails, headers, and
		* progress-only rows without a recorded event time) are intentionally absent.
		*/
		function extractRowTimes(nodes) {
			const times = /* @__PURE__ */ new Map();
			for (const node of nodes) {
				const time = timeOfChatNode(node);
				if (time !== void 0) times.set(node.key, time);
			}
			return times;
		}
		// src/client/RowTimesProbe.tsx
		let nextProbeToken = 0;
		/**
		* Headless session-scoped source. It lives in the conversation's input dock
		* (mounted for the whole session, including non-Chat views), reads the Chat
		* snapshot through DSH's standard hook, and publishes only its session's maps.
		*/
		function RowTimesProbe({ sessionId, useChat }) {
			const nodes = useChat((snapshot) => snapshot.nodes.values());
			const times = react.useMemo(() => extractRowTimes(nodes), [nodes]);
			const tokenRef = react.useRef(null);
			if (tokenRef.current === null) tokenRef.current = ++nextProbeToken;
			const token = tokenRef.current;
			react.useLayoutEffect(() => {
				rowTimeRegistry.publish(token, sessionId, times);
			}, [
				token,
				sessionId,
				times
			]);
			react.useLayoutEffect(() => () => {
				rowTimeRegistry.release(token);
			}, [token]);
			return null;
		}
		// src/client/index.tsx
		/** The only service needed while activating the Client half. */
		const inject = ["slots"];
		/**
		* Decorate timed Chat headers inline and observe the active Chat snapshot from
		* the session-scoped input dock. No Host state or Session event is written:
		* the projected node data is the sole source.
		*/
		function apply(ctx) {
			ctx.effect(() => ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay",
				id: "row-time.decorator",
				order: 80
			}, RowTimeDecorator)));
			ctx.effect(() => ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
				name: "conversation.input.dock",
				id: "row-time.probe",
				order: 1e3
			}, RowTimesProbe)));
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map