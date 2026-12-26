# AppLingo 产品总纲

> 0.3.0 整窗识别与透明原位标注已落地（Windows 已验收，macOS 待复核）；0.4.0 冷雾视觉已通过 Windows 实机验收，0.5.0 第三版 AI 视觉修订已定型、尚未实施，ACP AI 翻译另行定稿；0.1.6 资源提取器归档于 Git 历史。

## 定位与目标

**Learn the language of your apps.** 在真实英文软件中自然积累专业词汇，而不是被迫把软件切换为中文。用轻量、安静的桌面标注帮助理解，保留工作流和原文。

## 功能范围

- 主动快捷键识别当前完整可见窗口（浏览器与本地应用同一入口）。
- AI 按整窗上下文理解专业术语；译文原位呈现，按需清除。
- 按需系统英语发音、本地术语缓存及可选收藏。
- Windows、macOS 双端，用户自行授权 AI Agent；不自建模型付费账号服务。

## 视觉与交互

见 [视觉与交互规范](design-system.md)：第三版清亮 AI 视觉、语义 Token、Base UI 基础行为、JetBrains Mono 与原位流彩；保留原 Logo 几何形象与专注阅读的定位。

## 边界

不做持续监听、语音助手、自动点击、网页注入、目标应用修改或强制改变语言；不绕过系统保护或读取无关窗口。词库与布局以轻量为原则，先验证核心体验。

详见 [桌面应用壳 SPEC](../spec/2026-12-25-applingo-v02-tauri-shell.md) 与 [整窗翻译 SPEC](../spec/2026-12-25-applingo-v02-desktop-translation.md)。0.1.x 历史资料见 [0.1.0 里程碑](../roadmap/0.1.0.md) 与 [首版设计](../spec/2026-12-08-applingo-windows-v1-design.md)。
