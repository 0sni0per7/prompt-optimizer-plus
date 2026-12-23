# Changelog

本项目基于 Prompt Optimize v1.0.5 修改。版本号用于区分本地衍生版本，不代表原项目发布了同名版本。

## [2.3.3] - 2026-12-23

### Added

- 在 Codex 输入框底部提供“简洁 / 结构化 / 编程”三个直接执行按钮。
- 风格选择持久化到共享设置状态，并与 Codex++ 管理页保持同步。
- 优化完成后显示绿色“还原原文”状态，还原过程增加并发保护。

### Fixed

- 右键设置面板不再重复显示第二套优化风格选择控件。
- 重复优化始终以当前优化链的根原文为基础，避免叠加历史结果。
- 程序写入产生的合成输入事件不再错误清除原文基线和还原态。
- 输入框节点重建不再被误判为聊天切换。
- 优化结果写入采用有界复核和编辑器格式归一化，避免结果已生效却回退到剪贴板警示。
- 修复连续还原可能重复执行的问题。

## [2.2.0] - 2026-12-22

### Added

- 后台 `settings-changed` 实时广播。
- 设置 `revision` 与 `expectedRevision` 乐观并发检查。
- 对话框和 Codex++ 管理器订阅共享设置变化。
- 面板聚焦、恢复可见和对话框重开时的主动刷新。
- 设置同步与并发协调器测试。

### Fixed

- 一处保存后，另一处已打开设置面板不更新。
- 过期面板可能用完整旧设置覆盖新设置。
- 外部更新可能覆盖用户未保存修改。
- 管理器切换协议后未迁移默认 Base URL 和模型。
- 清除 API Key 后按钮禁用状态可能错误恢复。

### Security

- 广播仍只包含 `hasApiKey`，不包含 API Key。
- 保存队列串行化，校验失败时不写入、不广播。

## [2.1.0] - 2026-12-22

### Changed

- ✨ 控件从 fixed 坐标跟随改为输入框底栏内嵌 Flex 控件。
- 使用图标加文案的紧凑样式。
- 输入为空时隐藏宿主，不占位。
- 窄屏自动隐藏文案，极窄屏缩小图标按钮。
- 增加 `disabled`、`aria-disabled`、`aria-busy`、`hidden`、`inert` 和 `:focus-visible`。

### Referenced

- 布局和响应式交互参考 `Meowv/prompt`，详见 `NOTICE.md`。

## [2.0.0] - 2026-12-22

### Added

- Codex++ 拓展包结构。
- Windows DPAPI `CurrentUser` 加密设置文件。
- Codex++ 管理器安全设置面板。
- 后台直接代发 OpenAI/Anthropic 协议请求。
- API Key 清除功能。
- HTTPS、公网地址、无重定向和响应大小限制。
- 错误信息脱敏与公开状态投影。

### Changed

- 非敏感参数设置与敏感参数录入分离。
- 主页面不再持有或读取已保存的 API Key 明文。

### Removed

- 主页面 localStorage API Key 持久化。
- 页面使用认证头直连模型服务的旧请求路径。
- 固定覆盖式按钮定位。

## Upstream Baseline

- Prompt Optimize v1.0.5
- 来源：`BigPizzaV3/CodexPlusPlusScriptMarket`
- 原文件声明作者：Codex++ Community
- 首次公开提交作者显示名：iron-water

