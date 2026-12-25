# AppLingo 0.2.0 · Rust + Tauri + React 桌面应用壳

> 状态：已落地 · 2026-12-25 · 适用版本：0.2.0-alpha.0 · 关联总览：[整窗 AI 翻译与原位标注 SPEC](2026-12-25-applingo-v02-desktop-translation.md) · [技术架构](../architecture/overview.md)

## 背景与目标

在进入 0.2.0 窗口采集、OCR/无障碍、透明覆盖层与 ACP AI 翻译等核心能力之前，先在 `dev` 分支落地一个干净、可运行、可打包安装的 **Rust + Tauri 2 + React/TypeScript** 桌面应用壳，建立 0.2.0 的双端工程底座，并在 Windows 本机完成打包与启动验收。

## 已定范围与非目标

### 已定范围

- **目录与迁移**：在 `dev` 分支直接切为 Tauri 2 官方标准模板结构（根目录 `src/`、`package.json`、`vite.config.ts`、`index.html`、`tsconfig.json`、`components.json` 与 `src-tauri/` 平级），复用原有 React 19 / TypeScript / Vite 7 / Tailwind v4 / shadcn 组件与深浅色主题，以及 `assets/` 品牌图标。0.1.6 Go/Wails 历史代码已保留在 `main` 与 Git 历史，本轮清理 `dev` 上旧 Go/Wails 源码（`main.go`、`tray_position_windows.go`、`upgrade_windows.go`、`go.mod`、`go.sum`、`cmd/`、`internal/`、`build/`）及旧 `frontend/` 子目录。
- **Tauri 2 Rust 后端（`src-tauri/`）**：
  - 应用名 `AppLingo`，应用标识 `com.applingo.desktop`，窗口标题 `AppLingo`，默认尺寸 `900×600`（带合理最小尺寸）。
  - 单实例：使用 `tauri-plugin-single-instance`，二次启动时唤醒并聚焦主窗口。
  - 系统托盘：使用 Tauri 2 原生托盘图标与菜单；左键点击托盘图标显示/恢复并聚焦主窗口；右键菜单提供「显示主窗口」与「退出 AppLingo」；点击主窗口关闭按钮时隐藏到托盘而不直接退出进程（Windows/macOS 行为合理适配）。
  - 前后端 IPC 连通：提供一个最小 Tauri command `get_app_info`，返回结构化运行信息（`name`、`version`、`os`、`arch`），并配套 Rust 单元测试。
  - 图标与双端打包配置：以 `assets/applingo-windows-1024.png` 生成 `src-tauri/icons/` 所需双端图标；配置 Windows（NSIS 安装包）与 macOS（`.app` / `.dmg` 基础 bundle 配置）的 Tauri 打包参数。
- **React 前端壳（根目录 `src/`）**：
  - 移除 Wails 3 运行时调用与 0.1.6 资源提取器页面（`desktop.ts`、`TrayMenu.tsx`、`components/Results.tsx` 等）。
  - 引入 `@tauri-apps/api` 与 `@tauri-apps/cli`，按 Tauri 2 官方模板在根 `package.json` 提供 `dev`、`build`、`preview`、`tauri` 脚本。
  - 实现简洁的 0.2.0 主界面壳（`src/main.tsx` + `src/App.tsx` + `src/index.css` + `src/assets/app-icon.png`）：展示 AppLingo 品牌标识与标语（`Learn the language of your apps.`）、通过 `invoke("get_app_info")` 实时读取并展示应用版本与平台信息、以只读占位卡片列出后续 0.2.0 模块状态（全局快捷键、透明覆盖层、ACP AI Agent、系统发音与词库均为「待接入」）。
- **工程忽略规则**：更新 `.gitignore`，忽略 `src-tauri/target/` 及 Tauri/Node 本地临时产物；保留 `.idea/` 等既有规则。

### 非目标（本轮不做）

- 不实现全局快捷键、透明鼠标穿透覆盖层、窗口采集、OCR、无障碍树、ACP Client、AI 翻译、词库存储或 TTS 发音。
- 不修改根目录 `VERSION` 文件，不修改 `.github/workflows/release.yml`，不触发任何版本发布或 Git 提交/推送/切分支。
- 不删除 `docs/`、`.agents/`、`assets/`、`LICENSE`。
- 不在代码中写死任何个人本机绝对路径。

## 方案与契约

### 目录结构

- 仓库根目录（`src/`、`package.json`、`vite.config.ts`、`index.html`、`tsconfig.json`、`components.json`）：Vite 7 + React 19 + TypeScript + Tailwind v4 + shadcn UI + `@tauri-apps/api` + `@tauri-apps/cli`。
- `src-tauri/`：Tauri 2 Rust crate（`Cargo.toml`、`tauri.conf.json`、`build.rs`、`capabilities/default.json`、`icons/`、`src/main.rs`、`src/lib.rs`）。
- `assets/`：保留原始品牌素材及 0.1.x 架构图。

### IPC 契约

- Command：`get_app_info() -> AppInfo`
- 返回字段（camelCase 序列化）：
  - `name: string`（如 `"AppLingo"`）
  - `version: string`（取自包配置，如 `"0.2.0-alpha.0"`）
  - `os: string`（`std::env::consts::OS`）
  - `arch: string`（`std::env::consts::ARCH`）

### 打包与运行

- Windows 本地需可完成：
  1. 前端类型检查与构建（`npm run build`）
  2. Rust 校验与测试（`cargo test --manifest-path src-tauri/Cargo.toml`）
  3. Tauri 完整打包（`npm run tauri build`，产出可执行文件 `applingo.exe` 及 Windows NSIS 安装包 `.exe`）
  4. 真实启动构建产物并验证窗口/进程存活与正常退出。
- macOS 打包配置需按 Tauri 2 规范就绪（本机为 Windows，macOS 实际构建与运行留待 macOS 环境验证并如实记录）。

## 验收标准

- [x] `dev` 分支完成 Tauri 2 + Rust + React 壳迁移，旧 Go/Wails 源码已清理，`VERSION`、`.github/workflows/release.yml`、`docs/`、`assets/`、`.agents/` 未被误改。
- [x] 前端 `tsc --noEmit && vite build` 通过，无 Wails 残留引用。
- [x] `cargo test --manifest-path src-tauri/Cargo.toml` 通过（含 `get_app_info` 等核心逻辑单测）。
- [x] Windows 本机 `tauri build` 成功产出可执行文件与 NSIS 安装包。
- [x] 实测启动打包产物可正常拉起运行并退出，无崩溃或缺失资源报错；文档同步真实架构与验收结果。

## 验收结果（2026-12-25 · Windows x64）

- `volta run --node 24.23.0 npm run build`：通过（`tsc --noEmit && vite build`，2231 个模块）。
- `cargo test --manifest-path src-tauri/Cargo.toml`：通过（2 passed, 0 failed）。
- `volta run --node 24.23.0 npm run tauri build`：通过，生成 `src-tauri/target/release/applingo.exe`（8.50 MiB）与 `src-tauri/target/release/bundle/nsis/AppLingo_0.2.0-alpha.0_x64-setup.exe`（1.95 MiB）。
- 实机启动 `applingo.exe` 验证：主窗口正常渲染并通过 `get_app_info` 显示 `v0.2.0-alpha.0` 与 `Windows · x86_64`；点击关闭隐藏到托盘且进程保活；二次启动单实例唤醒并恢复主窗口；托盘右键菜单「显示主窗口 / 退出 AppLingo」退出码为 `0`。
- 尚未验证项：macOS 平台实际构建与运行、Windows NSIS 安装向导的交互式安装/卸载流程。
