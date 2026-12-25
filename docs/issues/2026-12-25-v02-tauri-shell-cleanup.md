# 0.2.0 桌面壳工程精简、IDE 迁移与规范收口

> 状态：已解决 · 2026-12-25 · 适用分支：`dev` · 关联 Spec：[Rust + Tauri + React 桌面应用壳](../spec/2026-12-25-applingo-v02-tauri-shell.md)

## 现象

0.2.0-alpha.0 桌面壳初步落地并对齐 Tauri 2 官方根目录结构后，经逐文件复查仍存在多处 0.1.6 历史遗留与工程粗糙点：

1. **旧 IDE 配置与本地构建遗留**：
   - 根目录 `.idea/` 保留了已失效的 0.1.6 Go/Wails 脚本与运行配置（`applingo.cmd`、`dev-applingo.cmd`、`runConfigurations/*.xml`）。
   - `.openidea/` 缺少项目级运行配置（`run.toml`），未承接原 Dev / Build 入口。
   - 根目录保留了未追踪的 0.1.5 / 0.1.6 旧安装包目录 `bin/`，`.gitignore` 仍留着 `/bin/`。
2. **前端遗留未用组件、依赖与配置缺失**：
   - `src/components/ui/` 中除 `card.tsx` 外，另有 11 个 0.1.6 提取器遗留组件完全未被使用；`package.json` 中的 `radix-ui`、`class-variance-authority` 亦无任何引用。
   - `vite.config.ts` 缺少 Tauri 2 官方模板推荐的 `clearScreen: false` 与 `server.watch.ignored: ["**/src-tauri/**"]`。
   - `src/index.css` 存在第 3 行排版遗留（`:root { color-scheme: light;`）以及两段完全重复的深色主题变量定义。
   - 缺少 Volta Node 版本固定配置，在本机默认 Node 16 环境下直接从终端或 OpenIDEA 运行 `npm run tauri dev/build` 会失败。
3. **行尾符混用与无引用旧图标**：
   - 根目录配置文件（`package.json`、`tsconfig.json`、`vite.config.ts`、`components.json`、`index.html`）为 CRLF，`src/` 与 `src-tauri/` 为 LF，缺少 `.gitattributes` 导致 `git diff --check` 持续输出换行符警告。
   - `assets/applingo-windows.ico` 为 0.1.6 Go 嵌入图标，现已无任何代码或文档引用。
4. **活文档与现状脱节**：
   - `README.md`、`AGENTS.md`、`docs/engineering/workflow.md`、`docs/architecture/overview.md` 仍将 `dev` 现状描述为「0.2.0 Rust 架构尚未实现」及旧 Go/Wails 构建命令。

## 预期

- 移除失效 `.idea/` 与旧 `bin/`，在 `.openidea/run.toml` 中配置 Tauri 2 Dev / Build / Rust Test 运行项（个人状态文件由 `.openidea/.gitignore` 忽略）。
- 仅保留当前壳实际用到的前端组件与依赖，补齐 `vite.config.ts` 官方 Tauri 开发项与 `package.json` 的 Volta Node 24 固定配置，整理 `src/index.css`。
- 全仓通过 `.gitattributes` 统一为 LF 行尾符，移除无引用的 `assets/applingo-windows.ico`。
- 活文档准确区分 `main`（0.1.6 历史稳定基线）与 `dev`（已落地 0.2.0-alpha.0 桌面壳）并更新真实命令；明确记录 `.github/workflows/release.yml` 须在合并 `main` 发布 0.2.0 前改写（本轮不动 `VERSION` 与发布工作流）。

## 修复方案

### 代码与工程配置（由 Codex 按本 Issue 执行）

1. **IDE 与旧产物清理**：
   - 删除 `.idea/` 与根目录旧 `bin/` 目录；从根 `.gitignore` 删除 `/bin/`（保留 `.idea/` 忽略以防误入旧 IDE 目录）。
   - 新增 `.openidea/run.toml`，配置三项标准运行配置：`AppLingo: Dev`（`npm run tauri dev`）、`AppLingo: Build`（`npm run tauri build`）、`AppLingo: Rust Test`（`cargo test --manifest-path src-tauri/Cargo.toml`）；在 `.openidea/.gitignore` 补充 `/run.local.toml`。
2. **前端精简与规范补齐**：
   - 删除 `src/components/ui/` 下 11 个未用组件（`alert.tsx`、`button.tsx`、`checkbox.tsx`、`collapsible.tsx`、`field.tsx`、`input.tsx`、`label.tsx`、`native-select.tsx`、`progress.tsx`、`separator.tsx`、`table.tsx`），仅保留 `card.tsx`。
   - 从 `package.json` 移除 `radix-ui` 和 `class-variance-authority`，添加 `"volta": { "node": "24.23.0" }`，更新 `package-lock.json` 并重新同步 `node_modules/`。
   - 更新 `vite.config.ts`，补齐 `clearScreen: false` 及 `server: { host: "127.0.0.1", port: 9245, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } }`（同步精简 `package.json` 中重复的 `vite` CLI 端口参数或保持一致）。
   - 整理 `src/index.css`：修复第 3 行换行排版，精简重复的深色主题变量块为单一 `@media (prefers-color-scheme: dark)` 声明（保持系统浅/深色自动切换视觉一致）。
3. **行尾符与资产清理**：
   - 新增 `.gitattributes`（`* text=auto eol=lf`），将项目源码及配置文件统一为 LF，消除 `git diff --check` 的行尾符告警。
   - 删除无引用的 `assets/applingo-windows.ico`（保留 `applingo-windows.svg`、`applingo-windows-1024.png`、`applingo-client-architecture.svg`）。
4. **约束与保留项**：
   - 保留 `src-tauri/tauri.conf.json` 中的 `useLocalToolsDir: true`（避免重新触发外网下载 NSIS 断流风险）。
   - 不修改 `VERSION`、`.github/workflows/release.yml`、`.agents/`、`LICENSE`。
   - 不提交、不推送、不切分支。

### 活文档同步（由 AGY 在验收通过后更新）

- 更新 `README.md`、`AGENTS.md`、`docs/engineering/workflow.md`、`docs/architecture/overview.md`、`docs/README.md` 与本 Issue 状态及实测结果。
- 风险记录：`.github/workflows/release.yml` 仍指向 0.1.6 Go/Wails 脚本，合并 `dev` 至 `main` 发布 0.2.0 前必须迁移为 Tauri 2 双端构建。

## 验收标准

- [x] `.idea/` 与旧 `bin/` 已清理，`.openidea/run.toml` 已配齐 Dev / Build / Test 运行项且无个人状态文件暴露。
- [x] `src/components/ui/` 仅保留 `card.tsx`，`package.json` 已移除 `radix-ui` / `class-variance-authority` 并固定 Volta Node 24，`vite.config.ts` 已补齐 Tauri 2 开发配置，`src/index.css` 排版与重复变量已清理。
- [x] `.gitattributes` 已生效，全仓文本文件行尾符统一为 LF，`assets/applingo-windows.ico` 已删除。
- [x] 直接执行 `npm run build`（不手动包 `volta run`）、`cargo test --manifest-path src-tauri/Cargo.toml`、`npm run tauri build`、`git diff --check` 全部通过。
- [x] 实机启动新构建的 `applingo.exe` 验证主窗口、关闭隐藏到托盘、单实例唤醒和托盘退出均通过；活文档同步完成。

## 验收结果（2026-12-25 · Windows x64）

- `node --version`：自动命中 Volta `v24.23.0`（无需手动 `volta run`）。
- `npm run build`：通过（`tsc --noEmit && vite build`，2231 个模块，CSS 产物由 30.59 kB 降至 10.92 kB）。
- `cargo test --manifest-path src-tauri/Cargo.toml`：通过（`2 passed, 0 failed`）。
- `npm run tauri build`：通过，生成 `src-tauri/target/release/applingo.exe`（8.50 MiB）与 `src-tauri/target/release/bundle/nsis/AppLingo_0.2.0-alpha.0_x64-setup.exe`（1.95 MiB）。
- 实机启动 `applingo.exe` 验证：主窗口正常显示、关闭隐藏到托盘不退出、二次启动单实例唤醒主窗口、托盘右键退出返回码 `0`。
- 尚未验证项：macOS 平台实际构建运行、Windows NSIS 安装向导交互式安装/卸载流程、OpenIDEA UI 内点击 `run.toml` 按钮实际触发。
