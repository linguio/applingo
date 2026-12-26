export type Locale = "en" | "zh-CN";
export type AppearanceMode = "system" | "light" | "dark";
export const PERMISSION_KEYS = ["accessibility", "input", "screen"] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];
export type Phase = "Idle" | "Scanning" | "Active";

export const DEFAULT_LOCALE: Locale = "en";

export interface ShowcaseMessages {
  title: string;
  meta: string;
  tagline: string;
  colorsTitle: string;
  typographyTitle: string;
  typographyMonoLabel: string;
  typographyLigatureLabel: string;
  typographyCjkLabel: string;
  typographyCjkSample: string;
  typographyWrapSample: string;
  controlsTitle: string;
  btnPrimary: string;
  btnSecondary: string;
  btnSubtle: string;
  btnGhost: string;
  btnDanger: string;
  btnLoading: string;
  btnDisabled: string;
  btnSmall: string;
  settingsIconLabel: string;
  sampleSwitchLabel: string;
  disabledSwitchLabel: string;
  badgesTitle: string;
  badgeNeutral: string;
  badgeInfo: string;
  badgeActive: string;
  badgeSuccess: string;
  badgeWarning: string;
  badgeDanger: string;
  inlineInfo: string;
  inlineSuccess: string;
  inlineWarning: string;
  inlineDanger: string;
  feedbackTitle: string;
  bannerWarnTitle: string;
  bannerWarnDetail: string;
  bannerWarnAction: string;
  bannerDangerTitle: string;
  bannerDangerDetail: string;
  triggerToast: string;
  openConfirm: string;
  permissionDemo: string;
  toastSavedTitle: string;
  toastSavedDesc: string;
  emptyState: string;
  motionTitle: string;
  confirmTitle: string;
  confirmDesc: string;
  confirmCancel: string;
  confirmAction: string;
  confirmToastTitle: string;
  confirmToastDesc: string;
}

export interface Messages {
  tagline: string;
  settingsLabel: string;
  settingsTitle: string;
  settingsSubtitle: string;
  settingsClose: string;
  settingsDone: string;
  appearanceLabel: string;
  appearanceModes: Record<AppearanceMode, string>;
  languageLabel: string;
  languageHint: string;
  languageNames: Record<Locale, string>;
  shortcutsSection: string;
  shortcutTriggerLabel: string;
  shortcutDismissLabel: string;
  shortcutFixedHint: string;
  themeSyncError: string;
  storageSaveError: string;
  localeSyncError: string;
  dismissNotification: string;
  toastRegionLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  sceneHeader: string;
  sceneStateIdle: string;
  sceneStateScanning: string;
  sceneStateActive: string;
  scenePreviewButton: string;
  sceneResetButton: string;
  sceneCaption: string;
  triggerHint: string;
  dismissHint: string;
  phaseLabels: Record<Phase, string>;
  statusUnavailable: string;
  statusNeedsAccess: string;
  statusShortcutStopped: string;
  statusListening: string;
  statusLoading: string;
  statusBrowserPreview: string;
  statusInfoError: string;
  statusRuntimeError: string;
  statusOpenSettingsError: string;
  desktopInfoUnavailable: string;
  serviceGroupTitle: string;
  serviceReadyTitle: string;
  serviceCheckingTitle: string;
  serviceCheckingDetail: string;
  serviceErrorTitle: string;
  serviceErrorDetail: string;
  serviceUnavailableTitle: string;
  servicePermissionsBlockedTitle: string;
  serviceScreenMissingTitle: string;
  serviceShortcutOffTitle: string;
  serviceOcrMissingTitle: string;
  macAllGranted: string;
  macRestartHint: string;
  winOcrChecking: string;
  winOcrMissing: string;
  winOcrEnglish: (tag: string) => string;
  winOcrFallback: (tag: string) => string;
  winLanguageSettings: string;
  permissions: Record<PermissionKey, string>;
  permissionGranted: string;
  permissionRequired: string;
  openPermissionSettings: (name: string) => string;
  permissionGuide: {
    title: string;
    review: string;
    resume: string;
    close: string;
    purpose: Record<PermissionKey, string>;
    instructions: string[];
    request: string;
    reveal: string;
    revealError: string;
    restart: string;
    restartError: string;
    ready: string;
  };
  roadmapGroupTitle: string;
  roadmapAcpTitle: string;
  roadmapAcpDetail: string;
  roadmapStudyTitle: string;
  roadmapStudyDetail: string;
  roadmapTag: string;
  footerTrayWindows: string;
  footerTrayMac: string;
  footerTrayBadge: string;
  footerMenuBarBadge: string;
  platformPreview: string;
  showcase: ShowcaseMessages;
}

const en: Messages = {
  tagline: "Learn the language of your apps.",
  settingsLabel: "Settings",
  settingsTitle: "Settings",
  settingsSubtitle: "Display preferences for the AppLingo desktop window.",
  settingsClose: "Close settings",
  settingsDone: "Done",
  appearanceLabel: "Appearance",
  appearanceModes: {
    system: "System",
    light: "Light",
    dark: "Dark",
  },
  languageLabel: "Interface language",
  languageHint: "Applies only to AppLingo menus and labels.",
  languageNames: {
    en: "English",
    "zh-CN": "Simplified Chinese",
  },
  shortcutsSection: "Global shortcuts",
  shortcutTriggerLabel: "Recognize active window",
  shortcutDismissLabel: "Dismiss overlay",
  shortcutFixedHint: "Fixed system shortcut · never captures AppLingo itself.",
  themeSyncError: "Could not sync native window titlebar theme.",
  storageSaveError: "Could not save preference locally; active for this session only.",
  localeSyncError: "Could not sync menu language with desktop runtime.",
  dismissNotification: "Dismiss notification",
  toastRegionLabel: "Notifications",
  heroTitle: "Recognize the active window on demand.",
  heroSubtitle: "Stays quiet in the background until you trigger it. Never alters the target app.",
  sceneHeader: "Active window preview",
  sceneStateIdle: "Idle",
  sceneStateScanning: "Scanning",
  sceneStateActive: "Annotated",
  scenePreviewButton: "Preview flow",
  sceneResetButton: "Reset preview",
  sceneCaption: "Illustrative mockup only · live recognition runs on your active window.",
  triggerHint: "Double-tap to scan active window",
  dismissHint: "Press to clear overlay immediately",
  phaseLabels: {
    Idle: "Ready",
    Scanning: "Scanning",
    Active: "Active",
  },
  statusUnavailable: "Unavailable",
  statusNeedsAccess: "Access required",
  statusShortcutStopped: "Shortcut off",
  statusListening: "Standby",
  statusLoading: "Checking runtime…",
  statusBrowserPreview: "Browser preview · desktop status unavailable",
  statusInfoError: "Could not read desktop runtime info.",
  statusRuntimeError: "Could not read recognition service status.",
  statusOpenSettingsError: "Open System Settings manually to grant access.",
  desktopInfoUnavailable: "Desktop info unavailable",
  serviceGroupTitle: "Recognition & permissions",
  serviceReadyTitle: "Window recognition is ready",
  serviceCheckingTitle: "Checking local recognition runtime…",
  serviceCheckingDetail: "Verifying global shortcut, overlay, and platform access.",
  serviceErrorTitle: "Recognition status unavailable",
  serviceErrorDetail: "Focus this window again to retry checking the desktop service.",
  serviceUnavailableTitle: "Overlay or window capture is unavailable",
  servicePermissionsBlockedTitle: "Grant access to listen for global shortcuts",
  serviceScreenMissingTitle: "Grant Screen Recording to capture windows",
  serviceShortcutOffTitle: "Global shortcut listener is not running",
  serviceOcrMissingTitle: "No local OCR language pack installed",
  macAllGranted: "Screen Recording, Accessibility, and Input Monitoring are granted.",
  macRestartHint: "If a new permission hasn’t taken effect, restart AppLingo.",
  winOcrChecking: "Checking Windows OCR language packs…",
  winOcrMissing: "Install at least one OCR language pack in Windows Language settings.",
  winOcrEnglish: (tag) => `Local OCR: ${tag} (English pack)`,
  winOcrFallback: (tag) => `Local OCR: ${tag} (English pack missing; using fallback)`,
  winLanguageSettings: "Language settings",
  permissions: {
    screen: "Screen Recording",
    accessibility: "Accessibility",
    input: "Input Monitoring",
  },
  permissionGranted: "Granted",
  permissionRequired: "Required",
  openPermissionSettings: (name) => `Open ${name} settings`,
  permissionGuide: {
    title: "Set up permissions",
    review: "Review permissions",
    resume: "Continue setup",
    close: "Close permission guide",
    purpose: {
      accessibility: "AppLingo uses Accessibility to locate the active window and align annotations.",
      input: "Input Monitoring lets AppLingo detect a double tap of Option while you use other apps.",
      screen: "Screen Recording lets AppLingo capture the active window for on-device text recognition.",
    },
    instructions: [
      "Select “Request & open settings” to open System Settings.",
      "Turn on AppLingo in the list.",
      "If AppLingo is missing, drag it from Finder into the list or click + to add it.",
    ],
    request: "Request & open settings",
    reveal: "Reveal AppLingo in Finder",
    revealError: "Couldn’t reveal AppLingo in Finder. Click + in System Settings to add it manually.",
    restart: "Restart AppLingo",
    restartError: "Couldn’t restart AppLingo. Quit and reopen it manually.",
    ready: "All permissions granted. The Option shortcut is ready.",
  },
  roadmapGroupTitle: "Planned next",
  roadmapAcpTitle: "ACP AI translation",
  roadmapAcpDetail: "Whole-window context translation via your authorized ACP agent.",
  roadmapStudyTitle: "Audio & vocabulary",
  roadmapStudyDetail: "In-context pronunciation and saved terms after translation lands.",
  roadmapTag: "Planned",
  footerTrayWindows: "Closes to system tray · right-click tray icon to quit",
  footerTrayMac: "Closes to menu bar · click menu bar icon to reopen or quit",
  footerTrayBadge: "Running in tray",
  footerMenuBarBadge: "Menu bar ready",
  platformPreview: "Web preview",
  showcase: {
    title: "AppLingo UI Showcase",
    meta: "0.5.0 Foundations",
    tagline: "Tokens · JetBrains Mono (no ligatures) · Base UI · Primer messaging hierarchy",
    colorsTitle: "Semantic Color Tokens",
    typographyTitle: "Typography & Ligature Check",
    typographyMonoLabel: "JetBrains Mono:",
    typographyLigatureLabel: "Ligatures off:",
    typographyCjkLabel: "CJK OS fallback:",
    typographyCjkSample: "在熟悉的软件里，理解真实语境中的英语表达。",
    typographyWrapSample:
      "Long wrapping stress test: Screen Recording, Accessibility, and Input Monitoring permissions must remain legible across narrow desktop window widths without clipping or horizontal overflow.",
    controlsTitle: "Buttons, Focus & States",
    btnPrimary: "Primary",
    btnSecondary: "Secondary",
    btnSubtle: "Subtle",
    btnGhost: "Ghost",
    btnDanger: "Danger",
    btnLoading: "Loading",
    btnDisabled: "Disabled",
    btnSmall: "Small",
    settingsIconLabel: "Settings icon",
    sampleSwitchLabel: "Sample toggle",
    disabledSwitchLabel: "Disabled toggle",
    badgesTitle: "Status Badges & Inline Feedback",
    badgeNeutral: "Neutral",
    badgeInfo: "Info",
    badgeActive: "Scanning",
    badgeSuccess: "Ready",
    badgeWarning: "Access required",
    badgeDanger: "Unavailable",
    inlineInfo: "Local OCR language pack check in progress.",
    inlineSuccess: "All macOS permissions are granted.",
    inlineWarning: "English OCR pack missing; using fallback tag.",
    inlineDanger: "Could not sync preference with native runtime.",
    feedbackTitle: "Banners, Toast, Confirm & Empty State",
    bannerWarnTitle: "Grant Screen Recording to capture windows",
    bannerWarnDetail: "Restart AppLingo after enabling permission in System Settings.",
    bannerWarnAction: "Open",
    bannerDangerTitle: "No local OCR language pack installed",
    bannerDangerDetail: "Install at least one OCR language pack in Windows Language settings.",
    triggerToast: "Trigger toast",
    openConfirm: "Open confirm dialog",
    permissionDemo: "Preview only. Request simulates a grant and Restart resets the demo.",
    toastSavedTitle: "Preference saved",
    toastSavedDesc: "Transient toast for non-obvious background confirmation.",
    emptyState: "Empty state · No items recorded yet.",
    motionTitle: "AI Flow & Annotation Wireframe Motion",
    confirmTitle: "Clear local preferences?",
    confirmDesc: "This demonstrates an interruptive Base UI AlertDialog reserved for irreversible actions.",
    confirmCancel: "Cancel",
    confirmAction: "Confirm",
    confirmToastTitle: "Confirmed",
    confirmToastDesc: "No settings were modified (showcase preview only).",
  },
};

const zhCN: Messages = {
  tagline: "在常用软件的真实环境中学习英语。",
  settingsLabel: "设置",
  settingsTitle: "设置",
  settingsSubtitle: "调整 AppLingo 主窗口的外观与界面语言。",
  settingsClose: "关闭设置",
  settingsDone: "完成",
  appearanceLabel: "外观主题",
  appearanceModes: {
    system: "跟随系统",
    light: "浅色",
    dark: "深色",
  },
  languageLabel: "界面语言",
  languageHint: "仅控制 AppLingo 自身菜单与界面文字。",
  languageNames: {
    en: "English",
    "zh-CN": "简体中文",
  },
  shortcutsSection: "全局快捷键",
  shortcutTriggerLabel: "识别当前活动窗口",
  shortcutDismissLabel: "退出并清除标注",
  shortcutFixedHint: "固定系统快捷键 · 不会识别 AppLingo 自身窗口。",
  themeSyncError: "标题栏主题同步失败。",
  storageSaveError: "无法写入本地偏好设置，仅本次运行生效。",
  localeSyncError: "无法同步托盘菜单语言。",
  dismissNotification: "关闭通知",
  toastRegionLabel: "通知提示",
  heroTitle: "按需识别当前活动窗口。",
  heroSubtitle: "常态静默待命，仅在你主动触发时工作，不修改目标应用。",
  sceneHeader: "整窗识别示意",
  sceneStateIdle: "待机",
  sceneStateScanning: "识别中",
  sceneStateActive: "已标注",
  scenePreviewButton: "预览流彩",
  sceneResetButton: "恢复待机",
  sceneCaption: "仅为界面示意 · 真实识别会直接作用于你当前聚焦的应用窗口。",
  triggerHint: "双击唤醒整窗识别",
  dismissHint: "按下立即清除流彩与识别框",
  phaseLabels: {
    Idle: "就绪",
    Scanning: "识别中",
    Active: "框选中",
  },
  statusUnavailable: "不可用",
  statusNeedsAccess: "需授权",
  statusShortcutStopped: "快捷键未启动",
  statusListening: "待命",
  statusLoading: "正在检查运行状态…",
  statusBrowserPreview: "浏览器预览 · 运行信息仅在桌面端可用",
  statusInfoError: "无法读取桌面运行信息。",
  statusRuntimeError: "无法读取识别服务状态。",
  statusOpenSettingsError: "请手动打开系统设置完成授权。",
  desktopInfoUnavailable: "桌面信息暂不可用",
  serviceGroupTitle: "识别服务与权限",
  serviceReadyTitle: "整窗识别与全局快捷键已就绪",
  serviceCheckingTitle: "正在检查桌面运行状态…",
  serviceCheckingDetail: "正在核验全局快捷键、覆盖层与平台权限状态。",
  serviceErrorTitle: "无法获取识别服务状态",
  serviceErrorDetail: "重新聚焦此窗口以再次检测桌面运行状态。",
  serviceUnavailableTitle: "透明覆盖层或采集权限不可用",
  servicePermissionsBlockedTitle: "需要系统授权以监听全局快捷键",
  serviceScreenMissingTitle: "需要屏幕录制权限以识别活动窗口",
  serviceShortcutOffTitle: "全局快捷键监听未启动",
  serviceOcrMissingTitle: "缺少本地 OCR 语言包",
  macAllGranted: "屏幕录制、辅助功能与输入监控均已授权。",
  macRestartHint: "若新授予的权限尚未生效，请重启 AppLingo。",
  winOcrChecking: "正在检测 Windows 本地 OCR 语言包…",
  winOcrMissing: "请在 Windows 语言设置中安装至少一个 OCR 语言包。",
  winOcrEnglish: (tag) => `本地 OCR：${tag}（英文语言包）`,
  winOcrFallback: (tag) => `本地 OCR：${tag}（缺少英文包，已使用备用语言）`,
  winLanguageSettings: "语言设置",
  permissions: {
    screen: "屏幕录制",
    accessibility: "辅助功能",
    input: "输入监控",
  },
  permissionGranted: "已授权",
  permissionRequired: "需授权",
  openPermissionSettings: (name) => `打开${name}系统设置`,
  permissionGuide: {
    title: "权限引导",
    review: "查看权限",
    resume: "继续授权",
    close: "关闭权限引导",
    purpose: {
      accessibility: "AppLingo 通过辅助功能定位当前窗口，让标注与原文对齐。",
      input: "开启输入监控后，在其他应用中双击 Option 也能唤醒 AppLingo。",
      screen: "屏幕录制权限允许 AppLingo 采集当前窗口，在本机识别文字。",
    },
    instructions: [
      "点击「请求并打开设置」进入系统设置。",
      "在列表中开启 AppLingo。",
      "若列表中没有 AppLingo，可从访达拖入应用，或点「+」添加。",
    ],
    request: "请求并打开设置",
    reveal: "在访达中显示应用",
    revealError: "无法在访达中显示应用，请在系统设置中点「+」手动添加 AppLingo。",
    restart: "立即重启 AppLingo",
    restartError: "无法重启 AppLingo，请手动退出后重新打开。",
    ready: "权限已全部授予，快捷键已就绪。双击 Option 即可开始。",
  },
  roadmapGroupTitle: "后续规划",
  roadmapAcpTitle: "ACP AI 整窗翻译",
  roadmapAcpDetail: "接入用户自行授权的 ACP Agent，结合整窗语境批量翻译。",
  roadmapStudyTitle: "发音与词库",
  roadmapStudyDetail: "在翻译落地后提供贴近原文的轻量发音与生词积累。",
  roadmapTag: "规划中",
  footerTrayWindows: "关闭窗口后在托盘运行 · 右键点击托盘图标可退出",
  footerTrayMac: "关闭窗口后常驻菜单栏 · 点击菜单栏图标可恢复或退出",
  footerTrayBadge: "托盘运行",
  footerMenuBarBadge: "菜单栏运行",
  platformPreview: "网页预览",
  showcase: {
    title: "AppLingo 组件展示页",
    meta: "0.5.0 基础体系",
    tagline: "Design Token · JetBrains Mono（关闭连字）· Base UI · Primer 消息层级",
    colorsTitle: "语义色板",
    typographyTitle: "字体与连字核验",
    typographyMonoLabel: "JetBrains Mono：",
    typographyLigatureLabel: "关闭连字：",
    typographyCjkLabel: "中文系统回退：",
    typographyCjkSample: "在熟悉的软件里，理解真实语境中的英语表达。",
    typographyWrapSample:
      "长文本换行压测：在较窄的桌面窗口下，屏幕录制、辅助功能、输入监控和 Windows OCR 语言状态说明均应完整折行，不发生裁切或横向溢出。",
    controlsTitle: "按钮、焦点与控件状态",
    btnPrimary: "主要按钮",
    btnSecondary: "次要按钮",
    btnSubtle: "轻量按钮",
    btnGhost: "幽灵按钮",
    btnDanger: "危险操作",
    btnLoading: "加载中",
    btnDisabled: "禁用态",
    btnSmall: "小尺寸",
    settingsIconLabel: "设置图标",
    sampleSwitchLabel: "示例开关",
    disabledSwitchLabel: "禁用开关",
    badgesTitle: "状态徽标与行内反馈",
    badgeNeutral: "中性",
    badgeInfo: "信息",
    badgeActive: "识别中",
    badgeSuccess: "已就绪",
    badgeWarning: "需授权",
    badgeDanger: "不可用",
    inlineInfo: "正在检测本地 OCR 语言包。",
    inlineSuccess: "macOS 所需权限均已授权。",
    inlineWarning: "缺少英文 OCR 语言包，已切换备用语言。",
    inlineDanger: "无法将偏好设置同步至桌面运行时。",
    feedbackTitle: "Banner、Toast、确认弹窗与空状态",
    bannerWarnTitle: "需要屏幕录制权限以识别活动窗口",
    bannerWarnDetail: "在系统设置中勾选权限后，请重启 AppLingo 使配置生效。",
    bannerWarnAction: "前往设置",
    bannerDangerTitle: "缺少本地 OCR 语言包",
    bannerDangerDetail: "请在 Windows 语言设置中安装至少一个 OCR 语言包。",
    triggerToast: "触发 Toast",
    openConfirm: "打开确认弹窗",
    permissionDemo: "仅供预览，点击请求可模拟授权，点击重启可重置示例。",
    toastSavedTitle: "设置已保存",
    toastSavedDesc: "仅在结果不明显时展示短暂 Toast 反馈。",
    emptyState: "空状态 · 暂无已记录条目。",
    motionTitle: "AI 流彩与原位线框动效预览",
    confirmTitle: "确认清除本地偏好？",
    confirmDesc: "此示例用于验证不可逆操作下的 Base UI AlertDialog 确认弹窗。",
    confirmCancel: "取消",
    confirmAction: "确认",
    confirmToastTitle: "已确认",
    confirmToastDesc: "展示页预览不会修改任何真实设置。",
  },
};

export const CATALOG: Record<Locale, Messages> = {
  en,
  "zh-CN": zhCN,
};
