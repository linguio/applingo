# AppLingo 工程协作与文档规范

> 项目专属约束。通用 Skills 通过根目录 AGENTS.md 定位本文件。

## 分支、提交与协作

- `main` 为稳定发布线，`dev` 为日常开发线。验收完成后经用户授权合并至 main；不擅自新建 feature/release 分支或 worktree，不复制工作区覆盖现有改动。
- 中文 Conventional Commits：`type(scope): 中文说明`（scope 可省略）；同一目标一起提交，独立改动分开。只提交当前授权范围，保留其他暂存/未暂存改动。破坏性变更使用 `!` 或 `BREAKING CHANGE:`。
- 使用仓库当前 Git 身份，不自动追加工具署名或 Co-authored-by；只在明确授权下提交、推送、合并或发布。交付提交号、范围和真实验证结论。
- 调度 Codex 仅在用户明确要求时启用；默认本机主力模型，支持时显式设置 `model_reasoning_effort=high`，用户指定优先。按实际环境和授权选择可写工作区与审批设置，不扩大权限。任务单只引用 Spec、限定范围和验证命令；在系统临时目录保存输入/输出与会话 ID。AGY 审 Diff、独立验收，最多两轮针对同一问题返工，仍失败则报告。找不到 Codex 不静默改由 AGY 编码。

## 文档规范

统一的目录、文件命名、正文结构、状态和归档规则见 [project-docs Skill](../../.agents/skills/project-docs/SKILL.md)；本文件只维护当前项目的专属工程与视觉约束。

## 0.2.0 目标工程基线（讨论中，尚未迁移）

- 技术方向：Rust Core + Tauri + React/TypeScript。Windows / macOS 的系统采集、OCR、无障碍、覆盖层、热键、发音分别封装；共享业务状态、ACP、文本映射与缓存。
- 先做双端最小原型再建立 Cargo、Tauri 及 CI 验收命令。此阶段不得声称 Rust 已实现，也不改 VERSION 或既有发布工作流。实际构建与测试命令以迁移落地后更新的本文件为准。
- [0.2.0 讨论 SPEC](../spec/2026-12-25-applingo-v02-desktop-translation.md) · [技术架构](../architecture/overview.md)。

## 0.1.x 当前可运行历史基线

- 当前真实实现为 0.1.6：Go 1.26、Wails 3、Cobra、React 19 / TypeScript / Vite、Windows WebView2；`main.go` 为桌面入口，`cmd/applingo/` 为 CLI，`internal/service/` 为业务服务，`frontend/` 为前端。
- Windows 构建与安装按 [README](../../README.md) 和 `build/windows/` 脚本：前端 `npm --prefix frontend ci`、`npm --prefix frontend run build`；Go 按受影响包执行测试，必要时 `go test ./...`；桌面构建用 `./build/windows/build.ps1`，安装包用 `./build/windows/package.ps1`。先确认平台、工具链和现有脚本后执行。
- 0.1.x 作为稳定历史基线归档；后续 Rust / Tauri 重构在 dev 单独立项，当前 Go/Wails 构建规则仍适用于本版本。
- Codex 通过当前平台实际可用的 CLI 路径启动，Windows 用 PowerShell/终端支持的调用方式，macOS 用本机 Shell；遵循当前 CLI 帮助与用户授权，不写死任何个人安装路径。
- 0.1.x 语言资源提取与验收资料保留，不擅删历史。产品设计与配色以项目自己的设计资产为准，不引入其他项目主题。
- 当前版本发布通过 `main` 的 `VERSION` 和 GitHub Actions 生成草稿安装包；测试通过后才发布。日常文档/Skills 不变更 `VERSION` 或触发发布。
