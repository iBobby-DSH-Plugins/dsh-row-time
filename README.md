# 会话时间戳

简体中文 · [English](https://github.com/iBobby-DSH-Plugins/dsh-row-time/blob/main/README.en.md)

给思考、工具调用和压缩记录加上本地时间，方便回溯执行过程。

![压缩记录右侧的本地时间](https://raw.githubusercontent.com/iBobby-DSH-Plugins/dsh-row-time/main/docs/images/event-time.webp)

DSH 0.3.0-rc.4 已验证隔离 Web 加载，rc.2 已验证 Web 显示。尚未在 Desktop 实测。

插件声明的 Node.js 版本范围 `>=22.18`

## 安装与使用

在 DSH Desktop 的「插件 → 添加插件 → Git 仓库」中粘贴以下地址，安装后完全退出并重新打开 DSH。

```text
https://github.com/iBobby-DSH-Plugins/dsh-row-time.git
```

打开对话即可在步骤标题右侧看到时间，无需设置。

| 示例 | 含义 |
|---|---|
| `21:53:23` | 单条记录的事件时间 |
| `21:52:39–21:53:05` | 过程组中最早和最晚的事件 |

仅在对话视图显示，不修改会话记录。用户消息、最终答复及缺少时间的步骤保持原样。[显示范围](https://github.com/iBobby-DSH-Plugins/dsh-row-time/blob/main/docs/DEVELOPMENT.md)

## 来源与许可

iBobby 的原创代码和文档采用 [MITNC-1.0](LICENSE)。
