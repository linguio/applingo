<p align="center"><img src="./assets/applingo-windows.svg" width="128" height="128" alt="AppLingo"></p>
<h1 align="center">AppLingo</h1>
<p align="center"><strong>Learn the language of your apps.</strong></p>

在常用软件的真实英文环境中学习英语，不必切换为中文界面。

## 0.2.0 · 桌面沉浸式英语

Windows / macOS 双端，**Rust + Tauri 2 + React/TypeScript**。目标为快捷键触发整窗识别、ACP AI 批量翻译与原位透明双语标注，不持续监听、不修改目标应用。

`窗口 → 本地识别 → ACP AI 翻译 → 坐标匹配 → 桌面标注`

- **当前进度（0.2.0）**：已收口并落地 Rust + Tauri 2 + React 桌面应用壳（官方根目录结构、单实例、原生托盘、最小 IPC 与 Windows / macOS 双端打包流水线）；核心窗口采集、透明覆盖层与 ACP AI 翻译留待后续版本推进。
- **下一版本（0.3.0，规划中）**：双击 Alt / Option 识别当前活动窗口、流彩描边、原位标注；Esc 退出。暂不接 ACP。
- **历史基线（0.1.x）**：0.1.6 Go/Wails Windows 语言资源提取器保留于 Git 历史及 `docs/` 归档。

## 开发与打包

```bash
npm run build                                    # 前端类型检查与构建
cargo test --manifest-path src-tauri/Cargo.toml  # Rust 单元测试
npm run tauri dev                                # 桌面开发运行
npm run tauri build                              # 桌面发布打包
```

## 文档

[文档中心](docs/README.md) · [产品总纲](docs/product/overview.md) · [技术架构](docs/architecture/overview.md) · [0.3.0 路线图](docs/roadmap/0.3.0.md) · [0.2.0 路线图](docs/roadmap/0.2.0.md) · [工程规范](docs/engineering/workflow.md) · [Agent 总纲](AGENTS.md)
