# AppLingo 技术架构

> 0.2.0 **目标**：Rust + Tauri + React，Windows / macOS。当前代码尚未迁移；0.1.6 的真实 Go/Wails 结构见历史基线及 [原架构图](../../assets/applingo-client-architecture.svg)。

## 目标技术基线与职责

| 层级 | 职责 |
|---|---|
| Tauri / React | 设置、账号授权状态、词库、快捷键说明及外观 |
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
- 真实工程目录、Cargo 配置、依赖版本、构建与发布方案在原型后落地并同步工程规范。未迁移前不将目标结构标记为已实现。

参阅 [讨论 SPEC](../spec/2026-12-25-applingo-v02-desktop-translation.md) 与 [工程规范](../engineering/workflow.md)。
