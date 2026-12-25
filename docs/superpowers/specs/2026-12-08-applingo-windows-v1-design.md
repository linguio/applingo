# AppLingo Windows 首版设计

> 历史归档：0.1.x（实际构建 0.1.6）原始设计/计划，保留原文及验收记录。现行版本工作以文档中心与路线图为准。

基线为本地 main 01f4273，隔离分支 tuna。Windows 首版使用 Go 1.26 单模块、Wails v3.0.0、Cobra、React 19、shadcn/ui、Node 24 LTS 和 WebView2。根 main.go 保持托盘入口，关闭窗口时隐藏，托盘可恢复和退出。frontend 无应用内顶栏，提供 Windows 原生窗口和文件对话框。当前窗口读取不在首版范围内。

## 发现与确认

读取 HKLM/HKCU 的 32/64 位 Uninstall 安装记录，只列出有 DisplayName 的项，以 hive/view/key 生成稳定 ID，并合并元数据相同的重复项。默认隐藏 SystemComponent=1、明确的更新 ReleaseType，以及由注册记录证实的 Windows 内置项、Windows KB 更新和 DriverStore 驱动。系统级 Microsoft Edge 使用精确安装记录、发布者、位置及卸载参数共同确认。独立安装的 Microsoft 产品与未知分类可见。两端调用同一规则，均可显示全部。安装位置优先用 InstallLocation，其次是可验证的绝对 DisplayIcon 文件的父目录。找不到时保留应用并提供手选入口。

显示安装位置及各个已识别资源根。首版仅识别安装位置下的 locales 和单层版本目录下的 locales，列出多个候选但由用户明确选择。GUI 用原生目录和文件选择器补路径。CLI 用重复 --root/--file 参数明确选择，roots 子命令可预览。默认不勾选整个安装目录。

## 提取与导出

首版读取 Chromium UTF-8 DataPack v5 的本地化 .pak。每个结果为 language、key（十进制资源 ID）、text、source（绝对文件路径），解析映射别名并保留不同 ID。语言来自文件名，可验证的标签按语言大小写约定输出，其余为 unknown。顺序为文件路径、数字资源 ID。保留原文及来源，局部文件失败记录诊断并继续。输入只覆盖确认的专用资源目录直接子文件及显式 .pak 文件，拒绝根目录、安装目录整体、UNC/设备路径、重解析点路径及用户资料目录。仅只读打开，解析器不执行或加载目标代码。禁止递归寻找未知资源。

Go 按规范化的同一应用版本 locales 目录、资源命名空间和资源 ID 对齐。不同目录各自独立，未识别命名空间的散文件按文件隔离。每行固定简体中文、英语、日语三列。缺失留空，其它语言排除，同一单元格的冲突留空并记录诊断。Key 和绝对来源供桌面详情和诊断使用。GUI 使用官方 shadcn/ui 组件，搜索覆盖三个值，导出可选全部或当前搜索结果。取消或整体失败时上次成功结果保持可用。

CSV 为 UTF-8 BOM，表头依次为「简体中文」「英语」「日语」，公式前缀用单引号保护。JSONL 每行仅含 zh-CN、en、ja 三个字段，保留原值。GUI 通过 Wails 原生保存对话框选择路径。CLI 写数据至 stdout、诊断至 stderr；取消或整体失败时不导出部分结果。

## 初版基线样本（逐语言行）

HKLM 的 Google Chrome 安装记录显示版本 158.0.8127.108，InstallLocation 为 C:\Program Files\Google\Chrome\Application。只读确认同一安装内存在 158.0.8127.108 和 158.0.8127.89 的 locales。验收只选择 158.0.8127.108 的 en-US.pak 和 zh-CN.pak，避免跨版本重复和其它格式。每包资源 35410 实测为 gzip 二进制，首版跳过且报告诊断。两包合计 25484 个索引 ID，对应 25482 条可导出文本。手工读二进制头与索引得到：

| 文件 | 字节 | 主条目 | 别名 | SHA-256 |
| --- | ---: | ---: | ---: | --- |
| en-US.pak | 540547 | 10823 | 1919 | CD66FD6DCCF3E172CD7BCF5ECB29955631DAB08CD1B0EC79A9A875153B5FC73F |
| zh-CN.pak | 550393 | 10530 | 2212 | CD81156B228EE3E1B41531F1767FDB7F69DB0FDBA4775107AACEE88802D5430F |

两个文件均为 v5、编码 1。资源 101 两端均为 Google Chrome，资源 104 分别为 en-US,en 和 zh-CN,zh，zh-CN 资源 147 为书签栏。资源包包含内部字符串，首版按资源 ID 原样枚举。接受 Chrome 自动更新导致哈希漂移，届时同批重测并记录版本与哈希。实施后用两个入口分别导出，逐行比较结果，并让 Excel 实际打开 GUI 保存文件验证中文及列分隔。

## 历史验收（旧四字段导出）

实际 Wails 窗口显示上述两个候选根，通过原生文件选择器确认 .108 的两份资源，再通过原生保存对话框导出。CLI 输入同两份资源，使用不同目录大小写仍得到逐字节相同的产物。各入口返回 25,482 条文本，分别报告两份资源包各跳过一个非 UTF-8 项。

| 格式 | GUI 和 CLI 共有的 SHA-256 |
| --- | --- |
| CSV | 9913B208F7CE2BD1D9DB58F5D6E1C1D1F1A8E2DC468AD4E089DD2C2EB9ABD4E2 |
| JSONL | 6B5C2941B7B98653FF1EAFB0684182EE6657E7F183849ACF0C35E7977D2F7077 |

本机 Excel 12.0 使用 Excel.Application COM 直接打开原生对话框产生的 CSV。实际读到 25,483 行和 4 列，表头为 language、key、text、source，C12786 为「书签栏」。本机产物保存在 `C:\Users\Administrator\AppData\Local\Temp\applingo-windows-v1-evidence` 的 `verified-gui.csv`、`verified-gui.jsonl`、`verified-cli.csv`、`verified-cli.jsonl`。

真实窗口取消第二次扫描后，首次的 25,482 条结果仍可查询和导出。另一次选择整个已识别版本资源根得到 726,237 条记录，桌面进程工作集约 1.2 GiB。首版保留全部已选结果在内存中，结果表按页渲染。

## 三列版本验收样本

选取 Google Chrome 158.0.8127.108 的 en-US.pak、zh-CN.pak、ja.pak。日语包 SHA-256 为 A84F7036C6114C2E511B2F6283DD7612E225828B7F28DCAB8BDD9EAEE9936A52。三包同一资源 ID 147 对齐为「书签栏」「Bookmarks bar」「ブックマーク バー」。每包跳过一个 gzip 二进制项，CLI 产出 12,741 条对照记录。

实际 Wails 原生保存的 CSV、JSONL 分别与 CLI 输出逐字节相同。Excel 12.0 打开桌面 CSV，读取 12,742 行和 3 列，并在第 45 行读到资源 147 的三个译文。桌面搜索 Bookmarks bar 后导出 12 条，保留了匹配行的三个译文。

实际桌面应用下拉与 CLI 默认各列出 52 项，显示全部各列出 193 项。系统级 Edge 和 KB5001716 在默认列表隐藏，开启全部后可见。Chrome 与用户独立安装的 VS Code 在两种模式都可见。
