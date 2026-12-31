# Chat Timestamps

[简体中文](README.md) · English

See when reasoning, tool calls and compactions happened in your local time zone.

![Local time on the right of a compaction row](https://raw.githubusercontent.com/iBobby-DSH-Plugins/dsh-row-time/main/docs/images/event-time.webp)

Verified with DSH 0.4.0-rc.2 through source review, automated checks and isolated Web loading. Desktop testing is pending.

Plugin Node.js range `>=22.18`

## Install and use

In DSH Desktop, open Plugins → Add plugin → Git repository and paste this URL. Quit and reopen DSH after installation.

```text
https://github.com/iBobby-DSH-Plugins/dsh-row-time.git
```

Open a conversation to see timestamps on the right of step headings. No setup is required.

| Example | Meaning |
|---|---|
| `21:53:23` | Time of one event |
| `21:52:39–21:53:05` | Earliest and latest events in a group |

Only the chat view changes. Stored events, user messages, final answers and steps without timestamps stay untouched. [Display rules](https://github.com/iBobby-DSH-Plugins/dsh-row-time/blob/main/docs/DEVELOPMENT.md)

## Sources and licensing

Original code and documentation by iBobby use [MITNC-1.0](LICENSE).
