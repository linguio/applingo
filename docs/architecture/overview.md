# AppLingo 技术架构

> **现状**：`0.3.0` 已落地 Rust + Tauri 2 + React 桌面壳、窗口采集、本地 OCR 与原位覆盖层（Windows 已验收，macOS 待复核）；ACP AI 翻译为后续目标，0.4.0 冷雾视觉已通过 Windows 验收、macOS 待复核；0.5.0 第三版 AI 视觉修订尚未实施；0.1.6 的 Go/Wails 历史基线保留于 Git 历史及 [原架构图](../../assets/applingo-client-architecture.svg)。

## 目标技术基线与职责

| 层级 | 职责 |
|---|---|
| Tauri / React | 主窗口、快捷键与权限状态；按视觉规范提供主题与外观设置；后续基础 UI 采用 Base UI 与共享语义 Token，承载 ACP 授权状态、词库 |
| Rust Core | 触发、窗口会话、统一坐标与文本语义、ACP 进程通信、缓存、取消与结果校验 |
| Windows 平台适配 | 窗口查找、Graphics Capture、UI Automation、系统 OCR、透明覆盖层、系统 TTS |
| macOS 平台适配 | 窗口查找、ScreenCaptureKit、Accessibility、Vision、透明覆盖层、系统 TTS |
| 本地数据 | 应用术语、上下文相关翻译缓存、收藏与设置；存储实现待原型后决定 |
| AI Agent | ACP / Codex 等支持的用户授权连接，整窗语境批量翻译；无自建付费模型服务器 |

## 数据流

```mermaid
flowchart LR
 A["全局快捷键"] --> B["平台窗口采集与本地识别"]
 B --> C["Rust 文本块 / 坐标 / 版本"]
 C --> D["缓存或 ACP"]
 D --> E["AI 译文 ID 校验"]
 E --> F["平台原位标注"]
 F --> G["用户主动发音 / 收藏"]
```

## 约束与验收

- UI 坐标由本地检测提供，模型只返回对应 ID 文本；发生滚动、焦点切换、窗口变化时失效检测。
- 优先窗口级屏幕权限与本地 OCR，避免上传无关屏幕、私密字段和可识别凭据。
- Tauri 透明穿透先进行双端实际验证；必要时使用平台原生渲染层，不强行把标注绑定于主 WebView。
- 当前工程已按 Tauri 2 官方模板落在根目录（`src/` + `src-tauri/`），构建与测试命令见 [工程规范](../engineering/workflow.md)；尚未实现的 ACP 翻译、发音及词库不得标记为已实现；后续按[视觉与交互规范](../product/design-system.md)统一主窗口、覆盖层的视觉和状态反馈，不重新设计平台识别链路。

参阅 [桌面应用壳 SPEC](../spec/2026-12-25-applingo-v02-tauri-shell.md) · [讨论 SPEC](../spec/2026-12-25-applingo-v02-desktop-translation.md) 与 [工程规范](../engineering/workflow.md)。
