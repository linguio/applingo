<p align="center"><img src="./assets/applingo-windows.svg" width="128" height="128" alt="AppLingo"></p>
<h1 align="center">AppLingo</h1>
<p align="center"><strong>Learn the language of your apps.</strong></p>

在常用软件的真实英文环境中学习英语，不必切换为中文界面。

## 0.2.0 · 新方向（讨论中）

一次快捷键触发完整可见窗口，AI 根据应用上下文批量翻译文字，并在原位置显示双语标注；按需发音，本地积累专业术语。

- Windows / macOS 双端，目标 Rust + Tauri + React。
- 本地窗口识别、OCR / 无障碍数据与透明覆盖层。
- ACP 接入已授权的 AI Agent；不要求传统付费 API Key，不承诺无限额度。
- 用户主动触发、不持续监听、不修改目标应用。

`窗口 → 本地识别 → ACP AI 翻译 → 坐标匹配 → 桌面标注`

## 当前实现与历史

当前代码仍为 0.1.6 Go/Wails Windows 语言资源提取器，0.2.0 Rust 架构尚未实现。旧版本代码、设计与验收记录已保留在 main 和 Git 历史。现有版本的运行/打包方式见 [工程规范](docs/engineering/workflow.md)。本轮不修改 VERSION 或发布安装包。

## 文档与协作

[文档中心](docs/README.md) · [产品总纲](docs/product/overview.md) · [技术架构](docs/architecture/overview.md) · [0.2.0 路线图](docs/roadmap/0.2.0.md) · [讨论 SPEC](docs/spec/2026-12-25-applingo-v02-desktop-translation.md) · [Agent 总纲](AGENTS.md)
