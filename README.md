# dsh-row-time

在 DSH 对话的「思考」「工具调用」「上下文注入」等带时间的单行流程标题右侧显示本机时间，例如 `21:53:23`；「执行了命令，运行了代码，已调用工具」这类过程组标题右侧显示组内的开始与结束时间，例如 `21:52:39-21:53:05`。时间处于同一行并右对齐；原标题或摘要让出位置，并按已有的省略号规则截断。它不改变行内容、顺序或 Session 记录。

## 兼容性

已验证：DSH 0.3.0-rc.2（源码、自动化检查与隔离 Web 实测）；尚未完成 Desktop 实测。

## 安装

在插件管理器中添加 GitHub 仓库 `https://github.com/iBobby-DSH-Plugins/dsh-row-time`，或使用 DSH CLI：

```sh
dsh plugin --profile desktop add "git+https://github.com/iBobby-DSH-Plugins/dsh-row-time.git"
```

Web profile 使用 `--profile web`。安装或更新后重启目标 Host 并刷新客户端。移除使用 `dsh plugin --profile desktop remove dsh-row-time`。安装的是随源码交付的 `lib/`，不需要本地构建。本地开发检出可把安装源换成 `link:/absolute/path/to/dsh-row-time`。

## 显示内容

- 时间为本机时区的 24 小时制 `HH:mm:ss`，只在 Chat 视图中显示；时间作为该行末尾的 flex 项留在同一行，随内容原生滚动。
- 思考行仅在存在非空推理时显示，取该步首个可见内容的记录时间；单纯回答的 Assistant 行不显示。
- 工具调用显示根调用的开始时间；只有调用头已滚出加载窗口时，才用结果事件时间兜底。
- 上下文注入、命令、已落地的压缩检查点、重试链首条使用各自记录的事件时间。
- 过程组标题使用该组直接成员的最早和最晚记录时间，显示为 `HH:mm:ss-HH:mm:ss`；只有一个不同时钟值时只显示一个时间。跨午夜不会添加日期；进行中的组随新成员到来自动扩展结束时间。
- 用户/steering 消息、最终回答、system prompt、workflow、turn 尾部操作、turn trigger，以及多行终止错误、输出上限提示和没有自身事件时间的进行中压缩行不显示。
- 时间会进入该行的可访问名称；它不参与文本选择。

时间由行内 `::after` 生成，`pointer-events: none`，不阻挡点击或展开，也留在行的 flex 布局里让标题/摘要按宿主原有规则显示省略号。过程组标题会占满整行宽度以把区间贴到右边缘，点击时间或右侧空白同样展开组。没有独立的绝对定位图层、滚动监听或逐帧位置重算；折叠、滚出裁剪范围、被粘性输入栏遮住，都随宿主行自身的裁剪和重叠关系一起发生。

## 边界

- 仅作用于 Chat 行；Trajectory 等其他视图不显示。
- DSH 0.3.0-rc.2 没有提供在行尾附加内容的官方槽位，因此显示依赖宿主 Chat 行的 DOM 标记（会话、节点键、flow kind、思考行、disclosure 行 / compaction 按钮、过程组标题）和节点载荷中的时间字段。宿主升级后需要先核对这些契约；详见[开发说明](docs/DEVELOPMENT.md)。
- 只有拥有单行标题的 disclosure / compaction 行和过程组标题会得到时间；这样原文才能按宿主已有规则用省略号截断。多行终止错误、输出上限提示等不显示时间，也不改这些行的布局。
- 时间只占用所在行自己的行尾 `::after`，不进入行的子元素；其他装饰因此可以并存，例如 dsh-statusbar-config 在压缩行内绘制的用量标签。
- 没有设置项和 Host 状态；停用或卸载后不留下 observer、时间映射或写入的数据。
- 测试和构建需要 Node.js ≥22.18；运行插件本身只交付 `lib/`，不要求用户安装开发依赖或执行构建。

## 开发

```sh
pnpm install --frozen-lockfile
pnpm build:runtime
pnpm check
```

实现、宿主 DOM 契约和检查覆盖见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 许可

[MITNC-1.0](LICENSE)
