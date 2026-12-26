# AppLingo 0.4.0 · 冷雾设计体系与整窗流彩升级

> 状态：已落地（Windows 已实机验收；macOS 已实现待 CI 与 Mac 实机复核） · 2026-12-25 · 适用版本：0.4.0 · [视觉与交互规范](../product/design-system.md) · [路线图](../roadmap/0.4.0.md) · [030 基线](../spec/2026-12-25-applingo-v03-window-recognition.md)

> 历史实现与验收记录保留；2026-12-25 后新视觉方向另见 [第三版基础 UI 修订 SPEC](2026-12-26-applingo-ui-foundations.md)，不回写为已实施。

## 背景与目标

030 已落地整窗 OCR、原位标注与 Google 四色常驻流光，Windows 实机通过，macOS 待复核。040 统一 AppLingo 自有视觉语言，提升常态界面、识别状态和标注的阅读体验，不改变核心生命周期。长期设计规则集中维护在[视觉与交互规范](../product/design-system.md)，不重复写死像素细节。

## 已定范围与非目标

- 主窗口、设置、权限引导、按钮、提示、图标与标注样式统一为冷雾主题、Material 3 Expressive 自绘 UI；不改黑白 Logo，不再使用 shadcn/ui，也不引入另一整套 UI 组件库。
- 提供系统 / 浅色 / 深色三种外观选择，默认跟随系统，选择本地保存；只设一套冷雾品牌色。
- 以冰雾极光替代 030 Google 四色。非呼吸效果，仅连续环绕流动；识别成功后渐淡、减速，未退出且会话仍有效时保持可感知的流动。
- 无关后端、识别算法、快捷键触发条件、权限、窗口定位、会话失效逻辑不重写。不更换现有 Rust/Tauri/React 技术底座。
- 历史版本规划说明：后续 050 为 [UI 重设计](../roadmap/0.5.0.md)，ACP / 发音词库顺延。
- 原路线图 040 的 ACP 翻译是独立功能计划，不属于这份视觉需求；接口、授权、正式 AI 翻译待独立 SPEC 定稿。保留 050 发音与词库后续计划，不将未讨论能力视为已实现。

## 方案与交互

1. **常态 UI**：保留 Logo、名称、英文标语、版本平台及真实运行状态。以快捷键入口/说明和能力状态列表组织主窗口，延续第 01 版的安静、分组界面；保留已有 Windows OCR 语言设置与 macOS 权限引导/跳转。没有实现的能力标记为规划中。设置中的外观切换即时生效，保留选择。
2. **设计体系**：按[规范](../product/design-system.md)建立共享语义 token 与自绘组件。先盘点 `src/App.tsx`、`src/index.css`、`components.json`、`src/components/ui` 和依赖引用；迁移真正使用的组件再清理无用依赖。字体、图标及素材本地化，避免为 UI 添加运行时外部请求。不得因自绘而损失标准控件的焦点、键盘与无障碍行为。
3. **环绕流彩**：当前 `src/overlay.css` 的 Google 四色固定速率应换成定稿色带与可连续变化的流速/透明度。保留整窗真实轮廓、透明中心、排除自身截屏、鼠标穿透。识别中流彩较明显；当前会话成功取得有效文字时，不重置渐变相位，连续减速和渐淡到稳定低亮度；不通过循环呼吸调节亮暗。退出、取消、窗口或内容失效时取消任务并清除；后续 ACP 状态接入遵循同样的工作中/成功/失败语义。
4. **识别框及失败状态**：当前阶段对识别到的原文区域仅以冷雾明暗自适应线框原位标识，不叠加文字浮标、不做额外操作，原文完全可读；不同主题、窗口背景和 DPI 下留有清晰对比。失败、无文字或权限缺失时给现有轻量提示并安全退出，不保留伪成功描边。系统减少动态效果开启时改为静态描边、无非必要运动。

```mermaid
stateDiagram-v2
 [*] --> Idle
 Idle --> Scanning: 双击 Alt/Option，定位有效窗口
 Scanning --> Active: 识别成功，连续渐淡减速
 Scanning --> Idle: 失败/无文字/取消/失效
 Active --> Idle: Esc/再次双击/会话失效
 note right of Active: 低亮持续环绕，无呼吸
```

## 实现与验收

- [ ] Windows 与 macOS 主界面使用冷雾语义色，系统/浅色/深色模式正确切换与保存；Logo 与原有功能状态保持一致，已有功能与权限入口无回归。（Windows 已实机验收；macOS 待验证）
- [x] 自绘 UI 统一形状、色彩、文字、焦点与状态；清理 shadcn/ui 和确认无引用的依赖，不引入其他整套组件库；键盘操作、文字对比与无障碍可用。
- [ ] 流彩颜色、轮廓、连贯性与[定稿动效](../product/assets/2026-12-25-cold-mist/AppLingo-Flow-Motion.mp4)一致；识别时明显，成功后渐淡减速不跳相位、持续轻柔流动，无呼吸或闪烁。（Windows 动效曲线单测与运行态覆盖层已验收，肉眼观感待实机复核；macOS 待验证）
- [ ] 目标窗口明暗混合、不同 DPI、多屏、焦点和失效场景中，标注可读、鼠标穿透、原文不遮挡，取消和失败后不残留；减少动态效果时静态反馈正确。（Windows 125% DPI 明暗混合采样单测与单屏实机全链路已验收；多屏与 macOS 待验证）
- [ ] 前端构建、Rust fmt/Clippy/单测、现有双端构建配置无回归；Windows 实机、macOS CI 与实机分别记录实际验收结果，未验证项不得勾选。（前端构建、Rust 校验与 Windows 打包/实机已通过；macOS CI 与实机待验证）

## 验收结果（2026-12-25 · Windows x64）

- 清理与依赖：`components.json`、`src/components/ui/card.tsx`、`src/lib/utils.ts` 已移除，`package.json` 已移除 `lucide-react`、`clsx`、`tailwind-merge`，无运行时外部字体/图标请求。
- `npm run build`：通过（`tsc --noEmit && vite build`，40 个模块，0 TypeScript/Vite 错误）。
- `cargo fmt --manifest-path src-tauri/Cargo.toml --check`：通过。
- `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`：通过。
- `cargo test --manifest-path src-tauri/Cargo.toml`：20 项单元测试通过，0 失败（含冰雾极光平滑积分减速、窗口边缘与逐标签背景亮度采样单测）。
- `cargo test --manifest-path src-tauri/Cargo.toml -- --ignored --nocapture`：交互集成测试 `capture_own_fixture_window` 通过（125% DPI 下 DWM 边界、WGC 内存帧亮度采样、OCR 回退 `zh-Hans-CN`、覆盖层排除截屏与鼠标穿透）。
- `npm run tauri build`：通过，产出 `src-tauri/target/release/applingo.exe` 与 `src-tauri/target/release/bundle/nsis/AppLingo_0.4.0_x64-setup.exe`（版本号 `0.4.0`；根 `VERSION` 与发布流程未改动）。
- Windows 实机验收（`src-tauri/target/release/applingo.exe`）：
  - 主界面浅色、深色、设置浮层与跟随系统切换已截图实测：冷雾色板、黑白 Logo、Hero 窗口线框插图、能力状态分组、原生标题栏明暗同步及冷重启持久化均正常生效。
  - 外部混合明暗桌面窗口实测：双击 `Alt` 触发扫描与标注覆盖层，DWM 边界精确对齐，前台焦点不丢失，鼠标 100% 穿透命中原窗口；标注态按 `Esc` 立即清除且按键被消费不透传；鼠标滚轮滚动立即清除覆盖层。
- 实机复核调整：按 Windows 实机观感调高冰雾极光在浅/深目标窗口下的色度、描边宽度与稳态可见度（扫描 `1.0` 连续渐淡至稳态 `0.78`，流速 `0.34 → 0.11 loops/s`，无呼吸闪烁），确保激活态常驻流彩清晰可辨；识别结果改为纯线框原位框选原文区域，不叠加文字、不做任何操作；主窗口定稿为 Expressive Material Bento 双栏布局（左侧整窗识别主卡、右侧 ACP 与发音词库规划卡、底部通栏实时状态条），窗口内嵌矢量 Logo 保持原图形路径并按冷雾浅/深主题适配底色（系统任务栏、托盘与安装包图标仍保留黑白）。
- 尚未验证项：macOS 平台 Objective-C（`src-tauri/src/macos/native.m`）CI 编译、macOS 实机冷雾主窗口/三项权限引导/全屏 Space 冰雾极光与识别框、Windows 多显示器不同缩放比及开启系统「减少动态效果」时的现场人工观感复核。

> 动效与组件的精确数值后续可随双端实机反馈微调；当前未修改根 `VERSION` 或触发发布。
