# AppLingo Agent 总纲

**Learn the language of your apps.** 0.2.0 已收口为 Rust + Tauri 2 + React 的 Windows/macOS 桌面应用壳；0.3.0 当前定稿方向为整窗识别与原位标注，尚未实施，ACP AI 翻译留待后续版本；0.1.6 Go/Wails 历史基线保留于 Git 历史与归档文档。不得宣称未实现或未验证能力。

## 先读

- [工程协作、分支、文档与验收规范](docs/engineering/workflow.md)
- [文档中心](docs/README.md)
- [当前 0.3.0 SPEC](docs/spec/2026-12-25-applingo-v03-window-recognition.md)
- [项目 README](README.md)

## Skills（跨项目通用）

- [git-commit](.agents/skills/git-commit/SKILL.md)：Git 提交与差异审查。
- [project-docs](.agents/skills/project-docs/SKILL.md)：统一文档分类、路径、命名、格式与维护。
- [agy2codex](.agents/skills/agy2codex/SKILL.md)：显式触发的 AGY 调度、Codex 编码与独立验收。

按当前任务读取相关项目文档与 Skill；通用流程及文档格式来自 Skills；项目专属规则来自 docs，互不重复。先区分已实现与计划，不擅自改动无关代码、历史或发布状态。
