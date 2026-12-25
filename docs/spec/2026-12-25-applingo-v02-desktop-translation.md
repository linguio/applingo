# AppLingo 0.2.0 · 桌面沉浸式英语重构

> 状态：讨论中 · 2026-12-25 · [0.2.0 路线图](../roadmap/0.2.0.md) · [桌面应用壳 SPEC](2026-12-25-applingo-v02-tauri-shell.md)

## 背景与目标

Learn the language of your apps. 保持日常软件为英文，在真实工作场景中自然理解专业术语、积累英语。0.1.x 的安装包资源提取覆盖有限，0.2.0 改为整窗 AI 翻译与原位标注。

不做网页专用插件，不改目标应用语言、文件、进程或网页 DOM。不要求用户持续对话，不自动点击、语音控制或一直监听屏幕。

## 已确定方向

- 核心架构改为 **Rust + Tauri + React/TypeScript**，支持 Windows、macOS；保留可复用的现有前端设计、品牌、历史源码与文档。平台能力分别适配，不承诺一个系统 API 通吃双端。
- 用户通过一次全局快捷键，主动触发当前目标应用的**完整可见窗口**。浏览器、原生、Electron 应用统一接入；不要求目标应用有可提取语言包。未显示的滚动内容不自动抓取，系统保护内容不绕过。
- 使用系统许可的窗口采集与本地 OCR / 无障碍文字树得到文字、语义和坐标。批量送入 AI 翻译，保留整窗上下文与专业术语；**不使用传统机器翻译作为默认方案**。
- 通过 ACP Client 连接用户自行登录的本地 Agent（优先验证 Codex ACP / ChatGPT 订阅）。AppLingo 无需自建模型付费 API Key 或用户账号体系，不保证账号可用额度、支持模型或未来服务条款。采用官方授权途径，不提取或共享私有会话凭据；商业化前另核对许可。
- 返回译文与原文本块 ID 对应的结构化结果；文字位置以本地识别为准，不让模型猜屏幕坐标。透明、可穿透的原位标注层保留英文原文，无须修改目标应用。
- 支持主动发音（系统英语 TTS，无模型翻译额度消耗）；生词/词组可选收藏及本地缓存，具体学习交互待讨论。

## 目标架构

```mermaid
flowchart TD
  H["全局快捷键 · 选中目标窗口"] --> C["Windows / macOS 原生窗口采集"]
  C --> O["无障碍树 + 本地 OCR · 文本 ID / 坐标"]
  O --> K["本地缓存 / 术语"]
  K -->|"未命中"| A["ACP Client · 已授权 AI Agent"]
  A --> R["结构化译文 · 按文本 ID 校验"]
  K -->|"命中"| R
  R --> L["原位透明标注 · 原文保留"]
  L --> V["主动词义 / 发音 / 收藏"]
```

Rust Core 负责窗口会话、文本块、ACP 通信、取消、缓存与标注模型。Tauri + React 为设置与词库 UI；标注层优先验证 Tauri 透明窗口和鼠标穿透，不能稳定兼容时拆为原生窗口。Windows 采用公开 Windows Graphics Capture / UI Automation / OCR；Mac 使用 ScreenCaptureKit / Accessibility / Vision。原生授权最小化，优先只发送用户触发的可见文本、必要语境及对应编号；整窗截图仅在确有必要且授权时发送，不持久保留截图，不取密码、安全输入或与本次窗口无关的内容。

## 待讨论

1. **翻译显示**：单独中文标注在原文旁/下，还是允许切换为覆盖模式？拥挤菜单如何排布。
2. **触发与生命周期**：首版确认触发快捷键、Esc 隐藏，窗口移动/滚动/切换是否立即清除或重新触发。
3. **Agent 与模型**：初版 Codex ACP 是否足够、延迟与额度耗用，是否允许用户选其他 ACP Agent；如何处理不支持订阅/无额度。
4. **发音和学习**：整段还是词组、悬停或直接点击、是否积累应用专属词库、缓存与用户清理入口。
5. **迁移范围**：保留 0.1.x 提取器作为历史，还是在未来可选引入为词库来源；0.2.0 不先复刻旧功能。

## 原型验收

- [ ] Windows 和 macOS 各能使用一次用户主动触发选中普通完整窗口，原文位置准确，浏览器与至少一个桌面应用可用。
- [ ] OCR / 无障碍文本 ID 与 AI 翻译一一对应；结构化输出错误时安全丢弃，超时取消，不出现旧窗口错位。
- [ ] 透明标注不抢占焦点、鼠标可穿透，缩放/Retina/多屏/窗口关闭/滚动变化不误标；可清除。
- [ ] 已授权 ACP Agent 一次性批量翻译，真实验证订阅身份、额度和耗时，不调用未经授权的工具；用户不需逐词交互。
- [ ] 系统发音与缓存可兼容双端，私密数据不被不必要捕获、存储或上传。

## 技术参考

- [Agent Client Protocol](https://agentclientprotocol.com/get-started/introduction) · [Codex ACP](https://github.com/agentclientprotocol/codex-acp) · [Sign in with ChatGPT](https://developers.openai.com/siwc/token-sharing-open-source)
- [Tauri 2](https://v2.tauri.app/) · [桌面覆盖层参考 Open Skydive](https://github.com/Valen-Team/open-skydive)（独立开源项目，只借鉴公开标注与捕获机制，不依赖私有 Skydive 接口）
- [macOS ScreenCaptureKit](https://developer.apple.com/documentation/screencapturekit) · [Windows Graphics Capture](https://learn.microsoft.com/en-us/windows/apps/develop/media-authoring-processing/screen-capture)
