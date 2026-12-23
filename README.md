# 提示词优化 优化版

面向 [Codex++](https://github.com/BigPizzaV3/CodexPlusPlus) 的安全提示词优化拓展。它在 Codex 输入框中提供内嵌式“简洁 / 结构化 / 编程”三个风格按钮，点击后按对应风格调用你自行配置的外部模型优化当前草稿；再次点击可取消，完成后可还原原文。

本项目是基于 **[Prompt Optimize](https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket/blob/main/scripts/prompt-optimize.js)** 的衍生修改版。原版署名为 **Codex++ Community**，原项目及托管仓库属于 `BigPizzaV3` 维护的 Codex++ Script Market。本项目还参考了 [Meowv/prompt](https://github.com/Meowv/prompt) 的输入框内嵌布局和响应式交互方式。

维护者：`0sni0per7`  
当前版本：`2.3.3`

## 来源项目

> [!NOTE]
> 请优先查看本项目的两个来源仓库：
>
> - 🔗 **[Meowv/prompt（增强提示词参考项目）](https://github.com/Meowv/prompt)**
> - 🔗 **[BigPizzaV3/CodexPlusPlusScriptMarket（Prompt Optimize 原版托管仓库）](https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket)**

## 免责声明

- 本项目暂时未征得上述两位作者的同意或授权。
- 本项目仅作为个人学习项目发布。
- 本项目不会有再次开发行为，也不会用于任何商业用途。
- 如本项目侵犯到上述两位作者的权益，请通过 issue 联系我；收到有效通知并核实后，我会马上删除该仓库。

> [!IMPORTANT]
> 当前项目尚未确定最终许可证。请先阅读 [NOTICE.md](NOTICE.md)，不要将本仓库误认为已经采用某个开源许可证。

## 原版出处

- 原项目：**Codex++ Script Market**
- 原脚本：**Prompt Optimize**
- 原文件：`scripts/prompt-optimize.js`
- 原仓库：<https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket>
- 原文件地址：<https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket/blob/main/scripts/prompt-optimize.js>
- 原文件声明作者：**Codex++ Community**
- 原仓库维护者：**[BigPizzaV3](https://github.com/BigPizzaV3)**
- 首次加入该脚本的公开提交：[`0b8ee36b3b`](https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket/commit/0b8ee36b3bed1a5f5a2338586efc3e3a26883974)，提交作者显示为 **iron-water**
- 本项目使用的基线：原版 `Prompt Optimize v1.0.5`
- 原版许可状态：检查时未在 `CodexPlusPlusScriptMarket` 仓库中发现 `LICENSE`、`LICENSE.md` 或 `COPYING`
- 宿主项目许可状态：`BigPizzaV3/CodexPlusPlus` 主仓库声明 `AGPL-3.0-only`，但其是否自动覆盖 Script Market 中的独立脚本仍需权利人确认

原版版权及署名归原作者和原项目权利人所有。本项目不声称拥有原版的版权，也不代替原权利人授予任何许可。

## 修改内容

- **改为 Codex++ 拓展包**：由原版单文件用户脚本改为包含 `codexpp.json`、渲染器、后台和管理器面板的拓展包。效果是获得受控的后台文件和子进程能力，同时保留原有 ✨ 优化入口。
- **重做密钥存储**：API Key 不再写入网页 `localStorage`。全部设置由后台用 Windows DPAPI `CurrentUser` 范围加密，保存到拓展数据目录的 `settings-v1.dpapi`。旧实现会在 Codex 进程重启后丢失页面级存储，新实现可在同一 Windows 用户上下文中解密。
- **限制密钥暴露范围**：API Key 只能在 Codex++ 管理器的沙箱面板中录入或清除。主 Codex 页面只能读取 `hasApiKey` 布尔状态，无法读回明文。
- **改为后台代发模型请求**：OpenAI/Anthropic 请求由本机后台直接发出，不再由 Codex 页面脚本携带认证头调用 LLM Bridge。API Key 不进入页面请求参数、不进入 Codex++ 请求日志。
- **收紧网络边界**：只允许 HTTPS 和公网解析地址，拒绝 URL 中的用户名、密码、查询参数和片段，禁止 HTTP 重定向，限制响应体大小和请求时长。
- **错误脱敏**：上游返回错误时，后台会移除 API Key、Bearer 认证信息和部分请求内容，再返回给界面。
- **重做按钮布局**：原版通过 `position: fixed` 跟随模型选择器，可能遮挡输入区或消息内容。新版将按钮作为普通 Flex 子项嵌入 Codex 输入框底部操作栏，位于左侧工具组与右侧模型/发送组之间。
- **增加响应式与辅助功能**：三个风格按钮使用紧凑尺寸并随窗口宽度收缩；使用原生 `disabled`、`aria-disabled`、`aria-busy`、`aria-label`、`hidden`、`inert` 和 `:focus-visible`。
- **空输入不占位**：空闲且草稿为空时隐藏整个按钮宿主；优化中保留取消入口；优化完成后显示“还原原文”状态。
- **设置双界面与单一数据源**：对话框负责非敏感参数，Codex++ 管理器同时管理非敏感参数和 API Key；两处最终写入同一个后台加密设置文件。
- **增加实时同步**：后台成功保存或清除密钥后广播 `settings-changed`，广播内容仅包含非敏感参数、`hasApiKey` 和修订号，不包含 API Key。
- **增加并发保护**：设置带有递增 `revision`，保存时提交 `expectedRevision`。如果另一个面板已经更新设置，过期保存会被拒绝，避免静默覆盖。
- **保护未保存修改**：任一面板存在脏修改时，不会被外部事件直接覆盖，而是显示冲突提示；关闭并重新打开或重新聚焦后可加载最新状态。
- **统一协议默认值迁移**：在管理器与对话框中切换 OpenAI/Anthropic 时，未自定义的 Base URL 和模型会按相同规则切换为对应默认值。
- **增加测试**：新增设置同步、未保存修改保护、重置、重开、修订号冲突、校验失败和公开状态边界测试。
- **保留提示词业务语义**：原版的三种风格、默认 system prompts、协议类型、优化/取消/还原触发逻辑均保持兼容，本次没有改写默认提示词正文。

完整条目见 [MODIFICATIONS.md](MODIFICATIONS.md)，版本变化见 [CHANGELOG.md](CHANGELOG.md)。

## 参考的插件

- 插件名称：**增强提示词 · Prompt Enhancement**
- 作者：**[Meowv](https://github.com/Meowv)**
- 仓库：<https://github.com/Meowv/prompt>
- 被参考文件：`prompt-enhancement.js`
- 许可状态：检查时未在该仓库中发现 `LICENSE` 或 `LICENSE.md`

具体借鉴内容：

1. 将按钮宿主嵌入输入框底部区域的普通 Flex 文档流，而不是使用覆盖式绝对定位。
2. 使用紧凑的“图标 + 文案”操作形态，并保持透明底、轻量悬停、按压反馈和 `:focus-visible`。
3. 空白草稿时隐藏整个宿主，并通过 `hidden`、`inert` 和 `aria-hidden` 避免留下占位或误聚焦。
4. 请求期间保留可点击的取消入口，完成后保留还原入口。
5. 在窄窗口中隐藏说明文字，仅保留图标，避免挤压发送按钮和输入区域。
6. 对底栏不可用场景做挂载回退，而不是重新退回全屏覆盖层。

本项目借鉴的是布局结构与交互原则，并针对当前 Codex DOM、拓展包生命周期、安全设置和实时同步需求重新实现；未直接复制该参考项目的完整脚本。参考项目署名不意味着其作者认可、担保或参与了本项目。

## 主要功能

- 在 Codex 输入框底部直接嵌入“简洁 / 结构化 / 编程”三个风格按钮。
- 支持 OpenAI 兼容 Chat Completions 与 Anthropic Messages。
- 支持简洁、结构化、编程三种优化风格。
- 支持取消请求、绿色还原态、持久化风格选择和右键打开非敏感设置。
- API Key 由 Windows DPAPI 加密保存。
- 主页面不能读回 API Key。
- 两处设置通过同一后台状态实时同步，并阻止并发旧页面覆盖新值。
- 不记录 API Key、提示词和认证头。

## 技术栈

- Codex++ 拓展运行时
- 浏览器端原生 JavaScript
- Node.js ESM 后台
- Windows DPAPI
- Node.js 内置测试脚本，无第三方依赖

## 安装

建议先下载后复制到 Codex++ 用户拓展目录，避免把 `.git` 目录放在活动拓展目录中。

```powershell
$repo = "$env:TEMP\prompt-optimizer-plus"
$target = "$env:APPDATA\Codex++\user_scripts\prompt-optimizer-plus"

git clone "https://github.com/0sni0per7/prompt-optimizer-plus" $repo
New-Item -ItemType Directory -Path $target -Force | Out-Null
Copy-Item -Path "$repo\*" -Destination $target -Recurse -Force
```

然后在 Codex++ 管理器中热重载或重启 Codex++。

## 使用

1. 打开 **Codex++ 管理器 → 本地拓展**。
2. 在 **提示词优化 优化版** 的更多操作中选择 **打开面板**。
3. 配置协议、Base URL、模型和 API Key 后保存。
4. 返回 Codex 输入框，输入提示词后点击内嵌的 **简洁 / 结构化 / 编程** 按钮。
5. 优化过程中再次点击当前按钮可取消；完成后按钮变为绿色“还原原文”，点击可恢复输入。
6. 再次选择其他风格时始终以优化前的原文为基础，不会叠加第一次结果。
7. 右键任意风格按钮可以打开非敏感参数对话框。API Key 仅在 Codex++ 管理器安全面板中维护。

## 安全边界

- 所有设置，包括 API Key，仅以 Windows DPAPI `CurrentUser` 密文保存在本机。
- API Key 只能在同一 Windows 用户上下文中解密。
- API Key 不写入 `localStorage`、`sessionStorage`、Codex++ 配置 JSON 或日志。
- API 请求由本机后台发出，页面脚本拿不到已保存的明文密钥。
- 优化时，输入框全文仍会发送到你配置的外部 API 服务商；这是功能本身的一部分。
- 本项目不能防御已经控制当前 Windows 用户会话的恶意程序、调试器或管理员级攻击。

## 测试

```powershell
npm test
```

或分别执行：

```powershell
node --check renderer.js
node --check backend/main.mjs
node --check backend/settings-coordinator.mjs
node backend/security-test.mjs
node tests/settings-coordinator.test.mjs
node tests/settings-sync.test.mjs
```

## 许可与声明

当前项目没有添加 `LICENSE` 文件，原因是上游脚本、宿主项目和参考项目的许可覆盖范围尚未完全确认。

- `TODO:` 确认原版 `Prompt Optimize` 的授权及衍生作品许可。
- `TODO:` 确认是否可以使用或适配 `Meowv/prompt` 的实现思路。
- `TODO:` 在权利人确认后，再选择兼容许可证并保留原版版权声明。
- 在完成确认前，本仓库只能作为源码公开，不应宣称已经采用 OSI 开源许可证。

详见 [NOTICE.md](NOTICE.md)。

