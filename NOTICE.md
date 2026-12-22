# NOTICE — 来源、署名与许可状态

本项目「提示词优化 优化版」是基于公开项目修改和重新实现的衍生作品。以下署名不会因为代码经过修改而消失。

## 1. 原版 Prompt Optimize

- 原项目：Codex++ Script Market
- 原脚本：Prompt Optimize
- 原仓库：<https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket>
- 原文件：`scripts/prompt-optimize.js`
- 原文件声明作者：Codex++ Community
- 原仓库维护者：[BigPizzaV3](https://github.com/BigPizzaV3)
- 首次引入该脚本的公开提交：<https://github.com/BigPizzaV3/CodexPlusPlusScriptMarket/commit/0b8ee36b3bed1a5f5a2338586efc3e3a26883974>
- 该提交的公开作者显示名：iron-water
- 本项目基线版本：Prompt Optimize v1.0.5

原版版权及署名归原作者和原项目权利人所有。

### 原版许可状态

截至本次发布检查：

- `BigPizzaV3/CodexPlusPlusScriptMarket` 仓库未发现 `LICENSE`、`LICENSE.md` 或 `COPYING`。
- `BigPizzaV3/CodexPlusPlus` 主仓库使用 `AGPL-3.0-only`。
- 主项目的 `AGPL-3.0-only` 是否覆盖 Script Market 中的独立 Prompt Optimize 脚本，尚未获得权利人明确说明。

`TODO:` 联系 BigPizzaV3、iron-water 或原项目其他权利人，确认：

1. Prompt Optimize 原脚本的许可证；
2. 是否允许修改后公开发布；
3. 衍生作品应使用何种许可证；
4. 是否需要保留特定版权声明或附加声明。

## 2. 参考的插件：增强提示词 · Prompt Enhancement

- 名称：增强提示词 · Prompt Enhancement
- 作者：[Meowv](https://github.com/Meowv)
- 仓库：<https://github.com/Meowv/prompt>
- 参考文件：`prompt-enhancement.js`

本项目参考了以下交互与布局思路：

1. 将按钮宿主嵌入输入框底部区域的普通 Flex 文档流。
2. 使用“图标 + 文案”的紧凑内嵌控件。
3. 空白草稿时隐藏按钮宿主，并设置 `hidden`、`inert`、`aria-hidden`。
4. 加载阶段保留取消入口，完成后保留还原入口。
5. 窄屏时隐藏文字，仅保留图标。
6. 使用轻量悬停、按压反馈和键盘焦点样式。

参考项目署名不表示 Meowv 认可、担保或参与了本项目。

### 参考项目许可状态

截至本次发布检查，`Meowv/prompt` 仓库未发现 `LICENSE` 或 `LICENSE.md`。

`TODO:` 如果需要复用参考项目的代码片段或相关素材，请先确认其授权。当前实现应继续保持在布局思路和交互原则层面的独立适配，不要直接复制无法确认许可的代码或素材。

## 3. 当前仓库的许可状态

本仓库目前未声明开源许可证，`package.json` 中的 `license` 为 `UNLICENSED`。

因此：

- 公开代码不等于授予使用权、修改权或再分发权。
- 在许可关系确认前，不应将本仓库描述为 MIT、Apache-2.0、GPL 或 AGPL 项目。
- 不得删除或替换原版作者、维护者、贡献者和参考项目的署名。
- 在完成上游许可确认前，不建议发布正式 Release 供他人下载集成。

`TODO:` 在以下事项完成后添加正式 `LICENSE`：

- 确认原版授权；
- 确认参考项目使用边界；
- 确认衍生作品可采用的目标许可证；
- 在本文件和 README 中同步更新许可结论。

