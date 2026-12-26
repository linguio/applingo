<p align="center"><img src="./assets/applingo-windows.svg" width="128" height="128" alt="AppLingo"></p>
<h1 align="center">AppLingo</h1>
<p align="center"><strong>Learn the language of your apps.</strong></p>

在常用软件的真实英文环境中学习英语，不必切换为中文界面。

## 整窗识别与原位标注

Windows / macOS 双端，**Rust + Tauri 2 + React/TypeScript**。目标为快捷键触发整窗识别、ACP AI 批量翻译与原位透明双语标注，不持续监听、不修改目标应用。

`窗口 → 本地识别 → 原位标注（0.3.0） → 冷雾体系（0.4.0） → 第三版 AI 视觉与基础 UI（0.5.0） → ACP AI 翻译（规划中）`

- **当前版本（0.5.0）**：已落地第三版清亮蓝色 AI 视觉体系与单一语义 Token 源（CSS / TypeScript / Rust / Objective-C 同步生成）、Base UI 基础组件与组件展示页（`?window=showcase`）、本地打包 JetBrains Mono（关闭连字，中文走系统回退）、默认英文 + 简体中文界面切换、扫描期上下往复光束（完成后平滑淡出 + 原位识别框自上而下点亮 + 外缘流彩减速低亮常驻）、第三版透明双端图标与 macOS 单色模板菜单栏图标，以及 macOS 分步权限引导与快捷热恢复（macOS 实机已验收，Windows 待 CI 与实机复核）。
- **后续规划**：ACP AI 整窗语境翻译及发音词库仍独立规划，待各自定稿后实施。
- **历史基线（0.1.x – 0.4.0）**：0.4.0 冷雾版、0.3.0 整窗识别、0.2.0 桌面壳与 0.1.6 Go/Wails 提取器均保留于 Git 历史及 `docs/` 归档。

## 开发与打包

```bash
npm run build                                    # 前端类型检查与构建
cargo test --manifest-path src-tauri/Cargo.toml  # Rust 单元测试
npm run tauri dev                                # 桌面开发运行
npm run tauri build                              # 桌面发布打包
```

## 文档

[文档中心](docs/README.md) · [产品总纲](docs/product/overview.md) · [技术架构](docs/architecture/overview.md) · [0.5.0 路线图](docs/roadmap/0.5.0.md) · [0.4.0 路线图](docs/roadmap/0.4.0.md) · [视觉与交互规范](docs/product/design-system.md) · [0.3.0 路线图](docs/roadmap/0.3.0.md) · [0.2.0 路线图](docs/roadmap/0.2.0.md) · [工程规范](docs/engineering/workflow.md) · [Agent 总纲](AGENTS.md)
