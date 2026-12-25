# AppLingo 技术架构

> 0.1.x 已实现基线（0.1.6），Windows。

## 技术基线

Go 1.26、Wails 3、Cobra、React 19 / TypeScript / Vite、Windows WebView2。无独立云端服务。

## 分层与职责

| 路径 | 职责 |
|---|---|
| `main.go` / `frontend/` | Wails 主窗口、托盘、原生对话框及 React 界面 |
| `cmd/applingo/` | Cobra CLI |
| `internal/service/discovery/` | Windows 安装应用与资源发现 |
| `internal/service/pathguard/` | 安全路径校验、只读边界 |
| `internal/service/extract/` | DataPack v5 解析、语言对齐、进度与诊断 |
| `internal/service/export/` | CSV / JSONL 导出 |
| `internal/service/desktop/` | GUI 异步任务、取消和结果管理 |
| `build/windows/` | Windows 构建与打包 |

```mermaid
flowchart TD
 A["Windows 安装记录 / 确认的资源"] --> B["发现 / 路径校验"]
 B --> C["DataPack 提取 / 多语言对齐"]
 C --> D["GUI / CLI"]
 D --> E["CSV / JSONL"]
```

[原始架构图](../../assets/applingo-client-architecture.svg) · [工程与验证规范](../engineering/workflow.md)。

## 验证边界

首版设计记录了真实 GUI、CLI、Chrome 语言包和 Excel 导出验收。此次收口仅核对仓库代码及文档，不重新执行 Windows 构建或安装验证；未发布新的安装包。
