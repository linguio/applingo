---
name: agy2codex
description: "Use when the user expressly invokes agy2codex or asks Antigravity to coordinate Codex CLI implementation and independently review and verify it."
---

# AGY × Codex

**角色分工：** AGY 主持讨论、计划、派发、审查与验收，Codex CLI 编写业务代码、测试和工程配置。本流程只在用户明确触发时启用；不自动用于日常小改动。

1. 读取当前仓库 `AGENTS.md` 和对应工程规范；核对工作区、分支、作用范围、可用终端、模型与推理设置。按宿主平台查找实际 Codex CLI，检查版本和受支持参数。找不到 Codex 就报告阻塞，不擅自换人编码。
2. 设计确认后编制简短任务单：目标与契约、允许/禁止触碰的范围、必须执行的验证、禁止的额外操作。引用现有 Spec/文件路径，不复制整篇源码。临时输入输出用系统临时目录。
3. 在项目允许的工作区调用 Codex CLI 的非交互执行模式，沿用用户指定或项目配置的模型、推理与权限设置。不得扩大授权、擅自提交或切分支。复杂任务按项目规则拆分，记录会话 ID、输出与退出状态。
4. AGY 亲自检查源码差异、范围与契约，独立运行受影响的验证和实际入口验收；不能以 Codex 自报 PASS 代替证据。缺环境则如实标明。
5. 发现问题时，优先复用原会话，返工单仅列明确的文件/问题、预期行为与验证命令；达到项目规定返工上限仍未通过则携差异和日志交还用户。
6. 通过后清理本次临时产物，更新 Spec/Issue 和实际验证结论；根据用户要求决定是否提交。仅要求审查时不擅自修改代码。
