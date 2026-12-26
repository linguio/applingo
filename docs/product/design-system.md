# AppLingo 视觉与交互规范

> 2026-12-25 第三版视觉方向已确认，Base UI 与 JetBrains Mono 已选定；0.5.0 新设计已落地实现（macOS 实机已验收，Windows 待 CI 与实机复核）。0.4.0 冷雾版的 Windows 验收记录见 [历史 SPEC](../spec/2026-12-25-applingo-v04-design-system.md)。本文为后续设计的唯一有效规范，不将项目专属规则写入公共 Skill。

## 设计原则

安静、清亮、克制；常态是易读的工具，AI 工作时才允许更鲜明的色彩与动效。采用成熟规范、复用基础行为，仅设计产品的特色。不要复制 Gemini、GitHub 或 shadcn 的视觉，也不延续四季主题、满屏装饰渐变或过度卡片化。

- 基础排版、间距、控件尺寸、信息层级、反馈以及空/加载/错误状态参考 [GitHub Primer](https://primer.style/product/getting-started/foundations/) 与 [公开 primitives](https://github.com/primer/primitives)，按桌面工具需求选取必要尺度；非强制引入 Primer 组件库。
- 色彩与动效参考 [Material 3](https://m3.material.io/) 与 [Gemini AI visual design](https://design.google/library/gemini-ai-visual-design)；键盘、焦点、可访问性语义参考 [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/)。
- 普通操作不需要重新发明。基础 HTML 控件优先；复杂弹层、菜单、选择、切换、焦点管理使用 [Base UI](https://base-ui.com/)，薄封装统一样式，不引入 shadcn 或 MUI 整套视觉组件。系统权限、原生菜单和托盘遵循平台原生规范。

## Design Token

维护一份语义化 Token 作为唯一来源：明暗表面和前景、主色、交互状态色、边框、字体与字号层级、间距、尺寸、圆角、阴影和动效。使用 Primer 的基础尺度作为起点，避免在页面反复写死数值；精确值在实际组件验证后沉淀为代码 Token，不在文档中重复维护。新配色以 [第三版视觉色板](assets/2026-12-25-google-ai/design-tokens.json) 为初始输入；错误、警告、禁用、选中及焦点按语义补足，不仅依赖色彩区分。

默认系统主题，支持本地保存浅色/深色切换。Windows WebView、macOS WebView 和各自必要的原生覆盖层共享语义与色值，平台渲染方式可不同；避免颜色、渐变和动效参数在 CSS、Rust、Objective-C 中分别维护。

英文和数字使用 **JetBrains Mono**，中文以及缺失字形使用操作系统字体回退；关闭代码连字，不内嵌中文字体，字体资源本地随应用分发，保留 [OFL 1.1](https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt) 与原始版权声明。操作界面优先英文，翻译结果支持中文；界面是否彻底取消已有中文本地化由产品版本范围决定。

Logo 保留既有 A、翻译气泡、文与小 A 的几何造型，第三版白底蓝色稿为视觉参考；最终导出的应用/托盘等资产按各平台用途适配，不另造品牌形象。通用操作图标保持一致的 Material Symbols 线性语言，特色标注/流彩/Logo 自绘。

## 组件与反馈

详见 [Primer 消息规范](https://primer.style/product/ui-patterns/notification-messaging/)，AppLingo 按影响范围选用：
- 行内反馈：字段错误、权限或功能状态；信息靠近相关操作。
- 短暂 Toast：成功或无需持续显示的结果；结果已明显时不重复通知。
- Banner：需要持续关注的错误、权限缺失或功能不可用；提供修复入口。
- 确认弹窗：仅需明确决定或有不可逆风险时中断操作。

消息语义分为信息、成功、警告、错误/不可用。加载、空、失败、禁用和键盘焦点均是完整状态；无悬停依赖，减少动态效果时保持可操作。尽量短句、明确下一步，避免靠颜色表达全部含义。

## AppLingo 专属交互

双击 Alt / Option 定位完整活动窗口，流彩沿实际窗口边缘环绕；扫描明显，识别成功后连续渐淡、减速，保持低亮慢速流动，非呼吸、不跳相位、不闪烁。Esc、取消、无有效识别或会话失效立即清除；减少动态效果时用静态描边。目标背景明暗/DPI 与应用主题独立适配。普通界面动效短促、自然、目的明确，约 140–240ms，持续流彩按原型观感及双端实测调校。

现有 OCR 阶段只保留透明原位线框，不覆盖原文字、不拦截鼠标。第三版原型里的点击释义、发音、收藏、双语切换仅是后续学习交互探索，不属于视觉重构需提前实现的功能。具体业务、权限、窗口定位和会话生命周期沿用已定 SPEC。

## 设计素材与维护

- [已确认的第三版交互原型及色板](assets/2026-12-25-google-ai/README.md) · [在线预览](https://applingo-motion-studio.realblossom1024.chatgpt.site/)
- [冷雾历史素材](assets/2026-12-25-cold-mist/) · [四季历史探索](assets/2026-12-25-four-seasons/README.md)（已取代，不用于新实现）。
- [设计体系更新 SPEC](../spec/2026-12-26-applingo-ui-foundations.md) · [第三版界面重设计 SPEC](../spec/2026-12-26-applingo-ui-redesign.md)。

后续组件按需封装，以一个组件展示页统一验证浅深、状态、焦点、键盘、长文及动效。主要维护 Token 与必要组件，不抄写上游规范，不做独立重型组件库；双端真实验收且验证可跨项目复用后，再抽取公共 UI 设计 Skill。
