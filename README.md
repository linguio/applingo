<p align="center"><img src="./assets/applingo-windows.svg" width="128" height="128" alt="AppLingo"></p>
<h1 align="center">AppLingo</h1>
<p align="center"><strong>Learn the language of your apps.</strong></p>

在常用软件的真实英文环境中学习英语，不必切换为中文界面。

## 整窗识别与原位标注

Windows / macOS 双端，**Rust + Tauri 2 + React/TypeScript**。目标为快捷键触发整窗识别、ACP AI 批量翻译与原位透明双语标注，不持续监听、不修改目标应用。

`窗口 → 本地识别 → 原位标注（0.3.0） → ACP AI 翻译（0.4.0）`

- **当前进度（0.3.0）**：已落地双击 Alt / Option 定位当前活动窗口、Google 四色双层常驻流光描边、本地整窗 OCR（Windows WGC + `OcrEngine` / macOS ScreenCaptureKit + Vision）、透明穿透原位标注与 Esc / 滚屏 / 窗口变更即时清除（Windows 实机已验收，macOS 待实机复核）。
- **当前视觉实现（0.4.0）**：冷雾主题及流彩已通过 Windows 实机验收，macOS 待复核。下一版 0.5.0 第三版 AI 视觉与基础 UI 体系修订已定型，尚未实施，详见设计规范；ACP AI 整窗语境翻译及发音词库仍独立规划。
- **历史基线（0.1.x / 0.2.0）**：0.2.0 桌面应用壳与 0.1.6 Go/Wails 提取器均保留于 Git 历史及 `docs/` 归档。

## 开发与打包

```bash
npm run build                                    # 前端类型检查与构建
cargo test --manifest-path src-tauri/Cargo.toml  # Rust 单元测试
npm run tauri dev                                # 桌面开发运行
npm run tauri build                              # 桌面发布打包
```

## 文档

[文档中心](docs/README.md) · [产品总纲](docs/product/overview.md) · [技术架构](docs/architecture/overview.md) · [0.5.0 路线图](docs/roadmap/0.5.0.md) · [0.4.0 路线图](docs/roadmap/0.4.0.md) · [视觉与交互规范](docs/product/design-system.md) · [0.3.0 路线图](docs/roadmap/0.3.0.md) · [0.2.0 路线图](docs/roadmap/0.2.0.md) · [工程规范](docs/engineering/workflow.md) · [Agent 总纲](AGENTS.md)
