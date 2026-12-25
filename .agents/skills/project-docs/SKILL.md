---
name: project-docs
description: "Use when recording or revising project documentation, design specs, roadmaps, architecture, issues, diagrams, or acceptance results."
---

# Project Docs

先读仓库根 `AGENTS.md` 及相关项目文档。以下是跨项目统一的文档规范；产品风格、技术栈、构建/验收命令和发布策略只写在项目自己的 docs。已有特殊目录须兼容历史，不另建重复体系。

## 目录、命名与正文结构

使用 UTF-8 Markdown。下表正文按顺序组织为二级标题或简短段落；无内容的章节省略，不为满足格式堆空模板。

| 文件与位置 | 用途 | 正文结构 |
|---|---|---|
| `README.md` | 对外项目入口 | 产品简介 → 核心功能 → 架构/使用 → 文档与协作链接 |
| `AGENTS.md` | Agent 精简入口 | 项目简介 → 相关规范链接 → 可用 Skills |
| `docs/README.md` | 文档中心 | 当前阶段 → 分类索引 → 历史/版本链接 |
| `docs/product/overview.md`、`docs/product/modules/<module>.md` | 产品定位、业务、交互 | 定位与目标 → 功能范围 → 视觉/交互 → 边界与现状 |
| `docs/architecture/overview.md`、`docs/architecture/<topic>.md` | 技术与底座 | 技术基线 → 分层/职责 → 数据流/架构图 → 约束与验证 |
| `docs/roadmap/<version>.md` | 版本路线图 | 版本目标 → 范围/优先级 → 交付清单 → 依赖与验收标准 |
| `docs/spec/YYYY-MM-DD-<topic>.md` | 需求与设计方案 | 背景目标 → 已定范围/非目标 → 方案与交互/数据契约 → 待定项 → 验收标准 |
| `docs/issues/YYYY-MM-DD-<topic>.md` | Bug 与体验整改 | 现象/复现 → 预期 → 排查/修复方案 → 验收结果 |
| `docs/engineering/workflow.md`、`docs/engineering/<topic>.md` | 工程协作与项目规范 | 适用范围 → 分支/协作 → 技术基线 → 构建/验证/发布 |

- 路线图按实际版本号命名（如 `0.1.0.md`）；Spec 与 Issue 一级平铺。主题用简短、可检索的小写英文连字符命名；历史文件不为改格式批量移动。
- 产品设计素材放 `docs/product/assets/`，架构/流程图放根 `assets/`；静态图优先 SVG，保留原始设计源及必要预览。颜色、字体和尺寸遵循当前项目视觉规范。Mermaid 可用于 Markdown 流程图。
- 新建 superpowers 设计和计划按 Spec/路线图归档，不另外生成平行目录；已有历史原路径保留并通过索引关联。

## 统一格式

- 每篇文档一个清晰 H1，标题下可用简短摘要；Spec、Issue、路线图在标题下标注状态及适用版本/日期（如有）。状态与内容必须一致。
- Spec：**讨论中 / 已定型 / 已落地 / 已取代**；Issue：**待排查 / 修复中 / 已解决 / 已取代**；Roadmap：**规划中 / 进行中 / 已完结 / 已取代**。其他活文档明确当前实现与计划，不能用未来方案冒充现状。
- 简洁中文为主，保留准确英文技术名、接口名和路径。Markdown 表格用于对照和归类，`- [ ]` 用于明确交付/验收项；已完成仅在有证据时勾选。使用相对链接连接仓库文档和素材。
- 记录结论、取舍、边界和必要验收，不复述聊天流水；不堆细枝末节、不写无依据的技术限制。实现后的验证注明实际结果、尚未验证项及依赖。

## 维护闭环

1. 根据任务类型定位已有文档，新需求写 Spec，Bug 写 Issue；范围及版本目标变更更新路线图。
2. 仅修改相关文档，保留已定稿设计、历史版本、素材、评审与问题记录；过时内容标明已取代，不擅自删除。
3. 需求/修复落地后以代码和实测为准更新产品/架构活文档、对应 Spec/Issue 状态与文档索引；变更文件名时修复相关链接和引用。
4. 检查标题、命名、状态、链接、目录和差异，报告真实结果。用户只要求文档时不改业务代码。
