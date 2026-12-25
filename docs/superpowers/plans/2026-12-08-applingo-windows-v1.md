# AppLingo Windows v1 Implementation Plan

> 历史归档：0.1.x（实际构建 0.1.6）原始设计/计划，保留原文及验收记录。现行版本工作以文档中心与路线图为准。

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** 在 Windows 从安装记录发现应用，确认资源范围并以 GUI 或 CLI 提取和导出相同的真实应用资源。
**Architecture:** 根 Wails 入口与 Cobra 命令分别消费共享发现、扫描及导出服务。桌面层负责异步进度、上次结果、原生对话框。
**Tech Stack:** Go 1.26 单模块、Wails v3.0.0、Cobra、React 19、shadcn/ui、Node 24 LTS 和 WebView2。
**Spec:** docs/superpowers/specs/2026-12-08-applingo-windows-v1-design.md

## Global Constraints

- Windows 首版，只读确认范围，不执行目标程序，不递归扫描安装目录和用户数据，不读取当前窗口。
- 根 main.go 保持 Wails 托盘入口。frontend 无应用内顶栏。
- Codex 主线。Cursor 用部分 Plus 做独立 Results UI。协调者安排 Antigravity 免费额度在双端贯通后短复核一次。
- 本地隔离分支可提交，禁止推送、合并与 PR。

## Review Focus

- 跨版本资源重复由显式选择隔离，任务 1。
- 重解析点及用户资料路径在枚举前验证，任务 2。
- 恶意损坏索引或别名越界跳过，任务 2。
- CSV 中的公式前缀、引号和换行安全，任务 3。
- 扫描取消与完成争用时由 job ID 和状态锁裁决，任务 4。

### 1. 安装发现和候选根

文件 internal/service/discovery/discovery.go、registry_windows.go、discovery_test.go。契约 List(ctx context.Context, all bool) ([]App, error)，Roots(app App) ([]string, error)。App JSON 字段 id,name,version,publisher,installLocation,classification。

- [ ] 测试 SystemComponent=1 隐藏，未知保留，已证实的 Windows 内置项、KB 更新和 DriverStore 驱动默认隐藏，all 显示全部，两个版本均识别且安装根本身不成为候选。
- [ ] go test ./internal/service/discovery，预期缺少实现。
- [ ] 用 x/sys/windows/registry 枚举四个视图，复用分类、去重和受限候选识别。
- [ ] 重跑同命令，预期通过。确认 Chrome 注册记录显示两个 locales。

### 2. 扫描确认范围

文件 internal/service/extract/scan.go、pak.go、scan_test.go。扫描契约 Scan(ctx context.Context, selection Selection, report func(Progress)) (Result, error)。Selection 含 roots、files、installLocation。Progress 含 filesDone、filesTotal、rowsFound。Result 含 rows、diagnostics。原始 Row 含 language,key,text,source。Result.rows 为 ComparisonRow，含 zh-CN、en、ja、key、sources。Diagnostic 含 source,message。

- [ ] 用最小 v5 合成包测试 ID、UTF-8、别名、unknown、坏偏移跳过、取消及 Windows junction 越界拒绝。
- [ ] go test ./internal/service/extract，预期缺少实现。
- [ ] 实现确认范围与文件去重，校验每级路径及重解析属性。用有界读取，验证头、顺序偏移、终止条目、别名下标及 UTF-8，逐文件提交诊断，扫描中检查 ctx。
- [ ] 重跑同命令，预期通过。实包选 en-US、zh-CN、ja。同目录与资源 ID 对齐为 12,741 行，三个 gzip 二进制项跳过。合成包验证缺项、其它语言、冲突及跨版本和命名空间隔离。

### 3. 共用序列化和 Cobra

文件 internal/service/export/export.go、export_test.go、cmd/applingo/main.go、main_test.go。契约 Write(w io.Writer, format string, rows []extract.ComparisonRow) error。CLI 提供 apps [--all]、roots --app ID、extract [--app ID] [--root PATH] [--file PATH] --format csv|jsonl。

- [ ] 测试中文 BOM、三列表头和值、逗号与换行、公式前缀、JSONL 仅含 zh-CN、en、ja，验证 stdout 和 stderr 隔离。
- [ ] go test ./internal/service/export ./cmd/applingo，预期缺少实现。
- [ ] 实现两类序列化及其错误传递。Cobra 使用信号上下文，诊断串行写 stderr，声明根或文件才扫描。
- [ ] 重跑同命令，预期通过。用 cmd 重定向保留 CLI 原始字节。

### 4. Wails 服务与接线

文件 main.go、internal/service/desktop/desktop.go、desktop_test.go、frontend/src/main.tsx、frontend/src/style.css。绑定 ListApps(all) 和 ResourceRoots(id)，PickRoot、PickFiles，StartScan(selection) 返回 job ID，ScanStatus(id) 返回状态快照，CancelScan(id)，SaveExport(format, jobID, indices) 返回保存路径或取消。状态 JSON 字段 id、state（running/succeeded/canceled/failed）、progress、result、error。只在 succeeded 发布新快照，旧成功 job 可导出到下一次成功。UI 轮询 active job，陈旧响应不更新界面。

- [ ] 测试旧成功结果在新扫描取消/失败后原样保留，重复取消无害，越界导出索引报错。
- [ ] go test ./internal/service/desktop，预期缺少实现。
- [ ] 实现带锁状态、原生目录/文件选择和原生保存，根入口注册服务，前端绑定应用列表、资源确认、扫描和结果。
- [ ] go test ./... 与 npm --prefix frontend run build，预期均成功。

### 5. 独立结果组件

Cursor 仅负责 frontend/src/components/Results.tsx 和该组件专属样式。提供 rows、busy、progress、diagnostics、onCancel 和 onExport(format, scope, indices)，scope 为 filtered 或 all，indices 对应共享对照结果索引，全部传 null。当前界面从官方 shadcn/ui 注册表引入交互组件。组件不直接调用 Wails。

- [ ] 验证固定三列、缺项留空、三列搜索、诊断、进度、取消及全部/筛选导出的实际行；扫描中旧结果仍能读取。
- [ ] 挂载组件后构建并在 Windows 桌面检查，保留无应用内顶栏布局。

### 6. 同一样本双端验收

- [ ] 在显示全部前后核对 Chrome 可见；选 158.0.8127.108 的三个语言 pak，验证另一版本无输出。
- [ ] CLI 与 GUI 各导出 JSONL、CSV，对应文件逐行或逐字节比较。验证资源 147 的中英日三个值、相同来源和 12,741 条对照记录。取消后确认旧结果仍在。
- [ ] 在实际桌面原生保存窗口保存 CSV，用 Excel.Application COM Workbooks.Open 打开该文件核对三列表头、列数、书签栏及其英日译文和行数，记录真实绝对路径与证据。环境缺失时记录阻塞，不以解析器代替 Excel。
- [ ] 关键节点交协调者安排一次只读复核。运行 go test ./...、前端构建、git diff --check；按已授权范围可进行仅本地提交。
