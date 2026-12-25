# AppLingo 工程规范

> 仅记录项目专属规则；通用提交、文档、Codex 协作流程由全局 Skills（[linguio/skills](https://github.com/linguio/skills)）提供。

## 分支与协作

- `main` 为稳定发布线，`dev` 为日常开发线；不擅自建 feature/release 分支或 worktree。
- 提交格式：中文 Conventional Commits（`type(scope): 中文说明`，破坏性变更用 `!` 或 `BREAKING CHANGE:`），不自动追加工具署名或 `Co-authored-by`。
- 启用 `agy2codex` 时：默认本机主力模型，显式设置 `--effort high`（`model_reasoning_effort=high`），同一问题最多返工 2 轮。

## 0.2.0 技术栈与命令（`dev`）

- 底座：Rust + Tauri 2 + React 19 / TypeScript / Vite 7 / Tailwind v4，采用 Tauri 2 官方根目录布局（`src/` + `src-tauri/`）。
- Node 版本已在 `package.json` 的 `volta` 字段固定为 `24.23.0`；OpenIDEA 运行项配置在 `.openidea/run.toml`。
- 常用命令：
  - 前端检查与构建：`npm run build`
  - Rust 单元测试：`cargo test --manifest-path src-tauri/Cargo.toml`
  - 桌面开发运行：`npm run tauri dev`
  - 桌面发布打包：`npm run tauri build`（Windows 产物位于 `src-tauri/target/release/applingo.exe` 与 `src-tauri/target/release/bundle/nsis/`）

## 发布与历史基线

- 发布通过 `main` 分支 `VERSION` 变更自动触发 [.github/workflows/release.yml](../../.github/workflows/release.yml)（Windows NSIS + macOS DMG 双端打包并创建 Release Draft，要求 `VERSION` 与 `src-tauri/tauri.conf.json` / `Cargo.toml` 版本一致）；在 `dev` 可通过 `workflow_dispatch` 手动测试双端打包（仅产出 Artifact，不建 Release）。
- 日常开发不改 `VERSION`；0.1.6 Go/Wails 历史代码与验收记录保留在 `main`、Git 历史及 `docs/`；视觉资产以 `assets/` 为准。
