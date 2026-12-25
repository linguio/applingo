# AppLingo Agent 总纲

**Learn the language of your apps.** 0.2.0 目标为 Rust + Tauri + React 的 Windows/macOS 桌面沉浸式英语工具：`dev` 分支已落地 `0.2.0-alpha.0` 桌面应用壳，核心翻译与覆盖层能力仍在讨论；`main` 分支保留 0.1.6 Go/Wails 历史稳定基线。重构按 SPEC 和路线图推进，不得宣称未实现或未验证能力。

## 先读

- [工程协作、分支、文档与验收规范](docs/engineering/workflow.md)
- [文档中心](docs/README.md)
- [项目 README](README.md)

## Skills（跨项目通用）

- [git-commit](.agents/skills/git-commit/SKILL.md)：Git 提交与差异审查。
- [project-docs](.agents/skills/project-docs/SKILL.md)：统一文档分类、路径、命名、格式与维护。
- [agy2codex](.agents/skills/agy2codex/SKILL.md)：显式触发的 AGY 调度、Codex 编码与独立验收。

按当前任务读取相关项目文档与 Skill；通用流程及文档格式来自 Skills；项目专属规则来自 docs，互不重复。先区分已实现与计划，不擅自改动无关代码、历史或发布状态。
