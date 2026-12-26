# AppLingo · AI 视觉与基础 UI 体系修订

> 状态：已落地（macOS 实机已验收，Windows 待 CI 与实机复核；适用版本：0.5.0） · 2026-12-27 · [长期规范](../product/design-system.md) · [视觉原型](../product/assets/2026-12-25-google-ai/README.md)

## 背景与目标

0.4.0 冷雾版已通过 Windows 实机验收，仍有 macOS 等未验证项。第三版 AI 视觉已被确认；这次只整理设计规范与现有 UI 的后续迁移范围，复用成熟交互以减少维护成本，不把项目实现冒充公共 Skill。

## 已定范围与非目标

- 采用第三版清亮、蓝色 AI 流彩视觉；四季方案及冰蓝试稿仅保留为历史。Logo 保留原几何形象，英文 JetBrains Mono、本地字体资源和许可证，中文使用系统回退。
- 基础排版和反馈参考 Primer，标准控件行为优先原生 HTML / Base UI，自定义视觉统一引用 Design Token；不引入整套带预设风格的组件库。
- 现有主窗口、外观设置、权限状态、系统入口及实际整窗识别覆盖层进行视觉一致性迁移；主窗口与原生覆盖层共用语义 Token。先建立必要基础组件和独立预览页，不为未出现的需求搭建大量组件。
- 保留现有 030/040 识别状态机、透明鼠标穿透、热键及权限；不修改 OCR 与 ACP 协议、翻译业务、发音和词库，不改发布版本。
- 保持原来的 ACP / 发音词库后续计划，第三版原型中模拟的学习交互不作为已实现能力，也不纳入本次开发。

具体界面布局和视觉交互见 [UI 重设计 SPEC](2026-12-26-applingo-ui-redesign.md)，不在本文重复记录。

## 待定项

英文界面迁移范围、最终安装包图标的小尺寸适配，以及实际双端文字密度与对比度。在设计系统实施时做组件及流彩验收，不为所有控件预先设定大量像素限制。抽取公共 Skill 放在验证阶段后，不影响当前项目文档。

## 验收标准

- [x] 共用语义 Token（`tokens/design-tokens.json` -> `scripts/sync-tokens.mjs` 生成 CSS / TS / Rust FFI，接入 `tokens:check`）、系统/浅深主题与持久化选择、默认英文 + 简体中文切换；常用组件均使用统一 Token。
- [x] 英文、数字 JetBrains Mono v2.304 本地加载（WebView 使用 WOFF2、macOS 原生提示通过 CoreText 加载 `JetBrainsMonoNL-Medium.ttf`），关闭代码连字，中文系统回退，无网络字体依赖；随应用保留 `OFL.txt` 与 `AUTHORS.txt`。
- [x] 基础组件占位、焦点、键盘、禁用/加载/成功/错误/空状态、消息层级及可读性已提供 `?window=showcase` 独立展示页并完成构建与模拟渲染核验。
- [ ] Windows / macOS 实机验收：macOS（签发 `AppLingo.app`、三项权限引导、双主题与中英文切换、菜单栏模板图标、扫描光束与低亮常驻流彩、原位识别框与 `Esc` 清除）已实机验收；Windows 构建与真机（多屏/DPI、混合明暗、减少动态效果、鼠标穿透）待 CI 与实机复核。
- [x] 前端构建（`npm run build`）、Rust 单测（`cargo test` 22/22）、`cargo clippy --all-targets -- -D warnings` 与 Clang arm64/x86_64 30 字段 FFI 对齐校验均已通过；Windows 端编译与实机待复核。
- [x] 原型与历史设计资料可回溯；ACP 与发音词库等未实施能力仍清楚标注为规划。
