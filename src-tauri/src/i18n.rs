use std::sync::atomic::{AtomicU8, Ordering};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Locale {
    En = 0,
    ZhCn = 1,
}

impl Locale {
    pub fn code(self) -> &'static str {
        match self {
            Locale::En => "en",
            Locale::ZhCn => "zh-CN",
        }
    }
}

static CURRENT: AtomicU8 = AtomicU8::new(Locale::En as u8);

pub fn current() -> Locale {
    match CURRENT.load(Ordering::Relaxed) {
        1 => Locale::ZhCn,
        _ => Locale::En,
    }
}

pub fn set(code: &str) -> Locale {
    let locale = match code {
        "zh-CN" | "zh" | "zh-Hans" => Locale::ZhCn,
        _ => Locale::En,
    };
    CURRENT.store(locale as u8, Ordering::Relaxed);
    locale
}

pub fn tray_show() -> &'static str {
    match current() {
        Locale::En => "Show AppLingo",
        Locale::ZhCn => "显示主窗口",
    }
}

pub fn tray_quit() -> &'static str {
    match current() {
        Locale::En => "Quit AppLingo",
        Locale::ZhCn => "退出 AppLingo",
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[allow(dead_code)]
pub enum Notice {
    NoTextFound,
    MacPermissionsRequired,
    MacNoForegroundWindow,
    MacOsVersionRequired,
    MacCaptureFailed,
    MacVisionFailed,
    WinSelectWindow,
    WinElevatedBlocked,
    WinProtectedWindow,
    WinServiceStartFailed,
    WinOcrPackMissing,
    WinCaptureFailed,
    WinOcrFailed,
    Cancelled,
    UnknownSetting,
}

pub fn text(kind: Notice) -> &'static str {
    match (current(), kind) {
        (Locale::En, Notice::NoTextFound) => "No text found to annotate",
        (Locale::ZhCn, Notice::NoTextFound) => "未找到可标注的文字",
        (Locale::En, Notice::MacPermissionsRequired) => "Grant permissions in AppLingo",
        (Locale::ZhCn, Notice::MacPermissionsRequired) => "请在 AppLingo 主窗口查看所需权限",
        (Locale::En, Notice::MacNoForegroundWindow) => "No active window found",
        (Locale::ZhCn, Notice::MacNoForegroundWindow) => "未找到可识别的前台窗口",
        (Locale::En, Notice::MacOsVersionRequired) => "Requires macOS 14 or later",
        (Locale::ZhCn, Notice::MacOsVersionRequired) => "窗口采集需要 macOS 14 或更高版本",
        (Locale::En, Notice::MacCaptureFailed) => "Screen Recording access needed",
        (Locale::ZhCn, Notice::MacCaptureFailed) => "无法采集此窗口，请检查屏幕录制权限",
        (Locale::En, Notice::MacVisionFailed) => "Vision text recognition failed",
        (Locale::ZhCn, Notice::MacVisionFailed) => "Vision 文字识别失败",
        (Locale::En, Notice::WinSelectWindow) => "Focus an app window to scan",
        (Locale::ZhCn, Notice::WinSelectWindow) => "请切换到可识别的应用窗口",
        (Locale::En, Notice::WinElevatedBlocked) => "Cannot scan elevated window",
        (Locale::ZhCn, Notice::WinElevatedBlocked) => "无法识别提权或受限窗口",
        (Locale::En, Notice::WinProtectedWindow) => "Window content is protected",
        (Locale::ZhCn, Notice::WinProtectedWindow) => "窗口受保护，无法采集",
        (Locale::En, Notice::WinServiceStartFailed) => "Recognition service unavailable",
        (Locale::ZhCn, Notice::WinServiceStartFailed) => "无法启动 Windows 识别服务",
        (Locale::En, Notice::WinOcrPackMissing) => "Install a Windows OCR pack",
        (Locale::ZhCn, Notice::WinOcrPackMissing) => "请在 Windows 语言设置中安装 OCR 语言包",
        (Locale::En, Notice::WinCaptureFailed) => "Window capture unavailable",
        (Locale::ZhCn, Notice::WinCaptureFailed) => "无法采集此窗口，请检查捕获权限或内容保护",
        (Locale::En, Notice::WinOcrFailed) => "Local text recognition failed",
        (Locale::ZhCn, Notice::WinOcrFailed) => "本地文字识别失败",
        (Locale::En, Notice::Cancelled) => "Cancelled",
        (Locale::ZhCn, Notice::Cancelled) => "已取消",
        (Locale::En, Notice::UnknownSetting) => "Unknown setting",
        (Locale::ZhCn, Notice::UnknownSetting) => "未知设置",
    }
}

pub fn ocr_fallback(tag: &str) -> String {
    match current() {
        Locale::En => format!("OCR fallback: {tag}"),
        Locale::ZhCn => format!("未安装英文 OCR，已使用 {tag}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_to_english_and_switches_to_zh_cn() {
        set("en");
        assert_eq!(current(), Locale::En);
        assert_eq!(tray_show(), "Show AppLingo");
        assert_eq!(text(Notice::NoTextFound), "No text found to annotate");

        set("zh-CN");
        assert_eq!(current(), Locale::ZhCn);
        assert_eq!(tray_show(), "显示主窗口");
        assert_eq!(text(Notice::NoTextFound), "未找到可标注的文字");

        set("unknown");
        assert_eq!(current(), Locale::En);
    }
}
