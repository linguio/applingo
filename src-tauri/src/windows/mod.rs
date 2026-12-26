mod capture;
mod hooks;
pub use capture::recognize;
pub use hooks::listen;

use crate::{
    i18n::{self, Notice},
    recognition::Phase,
    runtime::{self, Frame, Permissions, Target},
};
use std::sync::OnceLock;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use windows::Win32::{
    Foundation::*,
    Graphics::{Dwm::*, Gdi::*},
    Security::*,
    System::Threading::*,
    UI::{HiDpi::*, WindowsAndMessaging::*},
};

pub fn foreground() -> usize {
    unsafe { GetForegroundWindow().0 as usize }
}

unsafe fn elevated(pid: u32) -> windows::core::Result<bool> {
    let process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid)?;
    let mut token = HANDLE::default();
    let opened = OpenProcessToken(process, TOKEN_QUERY, &mut token);
    let _ = CloseHandle(process);
    opened?;
    let mut elevation = TOKEN_ELEVATION::default();
    let mut len = 0;
    let read = GetTokenInformation(
        token,
        TokenElevation,
        Some((&raw mut elevation).cast()),
        size_of::<TOKEN_ELEVATION>() as u32,
        &mut len,
    );
    let _ = CloseHandle(token);
    read?;
    Ok(elevation.TokenIsElevated != 0)
}

fn blocks_capture(self_elevated: bool, target_elevated: Option<bool>) -> bool {
    target_elevated.is_none_or(|elevated| elevated && !self_elevated)
}

pub fn bounds(hwnd: HWND) -> Option<RECT> {
    unsafe {
        let mut r = RECT::default();
        DwmGetWindowAttribute(
            hwnd,
            DWMWA_EXTENDED_FRAME_BOUNDS,
            (&raw mut r).cast(),
            size_of::<RECT>() as u32,
        )
        .ok()?;
        (r.right > r.left && r.bottom > r.top).then_some(r)
    }
}

pub fn target(window: usize) -> Result<Target, &'static str> {
    let none = i18n::text(Notice::WinSelectWindow);
    unsafe {
        let hwnd = HWND(window as _);
        let mut pid = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if window == 0
            || window != foreground()
            || pid == std::process::id()
            || hwnd == GetDesktopWindow()
            || hwnd == GetShellWindow()
            || !IsWindowVisible(hwnd).as_bool()
            || IsIconic(hwnd).as_bool()
        {
            return Err(none);
        }
        let mut name = [0u16; 128];
        let len = GetClassNameW(hwnd, &mut name) as usize;
        if matches!(
            String::from_utf16_lossy(&name[..len]).as_str(),
            "Progman"
                | "WorkerW"
                | "Shell_TrayWnd"
                | "Shell_SecondaryTrayWnd"
                | "#32768"
                | "tooltips_class32"
        ) || GetWindowLongPtrW(hwnd, GWL_EXSTYLE) & WS_EX_NOACTIVATE.0 as isize != 0
        {
            return Err(none);
        }
        let mut cloaked = 0u32;
        if DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, (&raw mut cloaked).cast(), 4).is_err()
            || cloaked != 0
        {
            return Err(none);
        }
        // 内置 Administrator 下同权窗口也可能全部标记为已提权。
        static SELF_ELEVATED: OnceLock<bool> = OnceLock::new();
        let self_elevated =
            *SELF_ELEVATED.get_or_init(|| elevated(std::process::id()).unwrap_or(false));
        if blocks_capture(self_elevated, elevated(pid).ok()) {
            return Err(i18n::text(Notice::WinElevatedBlocked));
        }
        let mut affinity = 0;
        if GetWindowDisplayAffinity(hwnd, &mut affinity).is_ok() && affinity != 0 {
            return Err(i18n::text(Notice::WinProtectedWindow));
        }
        let r = bounds(hwnd).ok_or(none)?;
        // DPI 不感知的目标会报告 96，浮层使用实际所在显示器的有效 DPI。
        let mut dpi = 0;
        let mut dpi_y = 0;
        let monitor = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        if GetDpiForMonitor(monitor, MDT_EFFECTIVE_DPI, &mut dpi, &mut dpi_y).is_err() {
            dpi = GetDpiForWindow(hwnd);
        }
        if dpi == 0 {
            return Err(none);
        }
        Ok(Target {
            window,
            pid,
            x: r.left,
            y: r.top,
            width: r.right - r.left,
            height: r.bottom - r.top,
            scale: dpi as f64 / 96.,
        })
    }
}

pub fn setup(app: &AppHandle) -> bool {
    capture::probe_language();
    let Ok(view) = WebviewWindowBuilder::new(
        app,
        "overlay",
        WebviewUrl::App("index.html?window=overlay".into()),
    )
    .title("AppLingo Overlay")
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .focused(false)
    .focusable(false)
    .visible(false)
    .resizable(false)
    .build() else {
        return false;
    };
    let Ok(h) = view.hwnd() else { return false };
    // 让 Tao 记住穿透状态后复核扩展样式，避免后续窗口更新丢掉 TOOLWINDOW。
    if !configure_overlay(h) || view.set_ignore_cursor_events(true).is_err() {
        return false;
    }
    unsafe {
        let style = GetWindowLongPtrW(h, GWL_EXSTYLE);
        SetWindowLongPtrW(h, GWL_EXSTYLE, style | WS_EX_TOOLWINDOW.0 as isize);
    }
    true
}

fn configure_overlay(h: HWND) -> bool {
    unsafe {
        let style = GetWindowLongPtrW(h, GWL_EXSTYLE);
        // 在设置 WS_EX_LAYERED 之前申请排除，否则 DWM 可能拒绝。
        if let Err(error) = SetWindowDisplayAffinity(h, WDA_EXCLUDEFROMCAPTURE) {
            eprintln!("无法设置覆盖层捕获排除: {error}");
            return false;
        }
        let flags =
            (WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TRANSPARENT | WS_EX_LAYERED).0 as isize;
        SetWindowLongPtrW(h, GWL_EXSTYLE, style | flags);
        GetWindowLongPtrW(h, GWL_EXSTYLE) & flags == flags
    }
}

pub fn permissions() -> Permissions {
    Permissions {
        screen: windows::Graphics::Capture::GraphicsCaptureSession::IsSupported().unwrap_or(false),
        accessibility: true,
        input: true,
    }
}

pub fn settings(kind: &str) -> Result<(), String> {
    if kind != "language" {
        return Err(i18n::text(Notice::UnknownSetting).into());
    }
    std::process::Command::new("explorer.exe")
        .arg("ms-settings:regionlanguage")
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

pub fn hide(app: &AppHandle) {
    if let Some(view) = app.get_webview_window("overlay") {
        if let Ok(h) = view.hwnd() {
            unsafe {
                let _ = ShowWindow(h, SW_HIDE);
            }
        }
        let _ = view.emit_to("overlay", "recognition", Frame::default());
    }
}

pub fn render(app: &AppHandle, target: Option<Target>, frame: Frame) {
    let Some(view) = app.get_webview_window("overlay") else {
        return;
    };
    let Ok(h) = view.hwnd() else { return };
    unsafe {
        let (x, y, w, height) = if let Some(t) = target {
            (t.x, t.y, t.width, t.height)
        } else {
            let mut p = POINT::default();
            let _ = GetCursorPos(&mut p);
            let mut info = MONITORINFO {
                cbSize: size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            let _ = GetMonitorInfoW(MonitorFromPoint(p, MONITOR_DEFAULTTONEAREST), &mut info);
            let r = info.rcWork;
            ((r.left + r.right) / 2 - 320, r.top + 30, 640, 120)
        };
        if SetWindowPos(h, Some(HWND_TOPMOST), x, y, w, height, SWP_NOACTIVATE).is_err() {
            return;
        }
    }
    let _ = view.emit_to("overlay", "recognition", frame);
}

// React 已经替换上一帧后才显示，隐藏期间积压的事件也必须再次校验。
pub fn show(view: tauri::WebviewWindow, id: u64, phase: Phase) {
    if view.label() != "overlay" {
        return;
    }
    if id == 0 {
        runtime::subscribed();
    } else if runtime::can_show(id, phase) {
        if let Ok(h) = view.hwnd() {
            unsafe {
                let _ = ShowWindow(h, SW_SHOWNOACTIVATE);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::blocks_capture;

    #[test]
    fn elevation_blocks_only_higher_or_unqueryable_targets() {
        for (self_elevated, target_elevated, blocked) in [
            (false, Some(false), false),
            (false, Some(true), true),
            (false, None, true),
            (true, Some(false), false),
            (true, Some(true), false),
            (true, None, true),
        ] {
            assert_eq!(
                blocks_capture(self_elevated, target_elevated),
                blocked,
                "self_elevated={self_elevated}, target_elevated={target_elevated:?}"
            );
        }
    }
}
