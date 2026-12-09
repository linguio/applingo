---
name: github-commit
description: Use when asked to draft, review, or create a Git commit for this project.
---

# Git 提交规范

- 按改动目的组织提交。同一功能所需的代码、测试和配置可以一起提交，即使涉及多个文件。独立的功能、修复或资源更新分别暂存、检查并提交。同一个文件包含多项独立改动时，可按差异块暂存。
- 根据此次提交的实际改动编写说明，执行提交前检查已暂存的差异。
- 遵循 Conventional Commits，标题格式为 `type(scope): 中文描述`，`scope` 可省略。按改动选择英文类型，如 `feat`、`fix`、`docs`、`refactor`、`test` 或 `chore`。
- 标题和正文使用简洁的中文。需要解释原因或影响时，空一行再写正文。有破坏性变更时使用 `!` 或 `BREAKING CHANGE:` 标记。
- 提交使用当前仓库配置的 Git 身份。禁止添加任何 `Co-authored-by` 附注或自动化工具署名。提交后检查作者信息和附注。
- 用户只要求提交说明时，直接给出文案。用户明确要求提交时，才执行 `git commit`。

示例：`docs: 更新项目介绍`
