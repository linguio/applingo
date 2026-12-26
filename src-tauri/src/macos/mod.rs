use crate::{
    i18n::{self, Notice},
    recognition::{Rect, Scan, ToneMap, Word},
    runtime::{self, Frame, Input, Permissions, Target},
};
use std::{
    ffi::{c_char, c_void, CStr},
    path::Path,
    process::Command,
};
use tauri::AppHandle;

// AppKit 只在主线程访问。工作线程仅持有值类型的窗口标识和坐标。
#[repr(C)]
#[derive(Default)]
struct WindowInfo {
    id: u32,
    pid: u32,
    x: i32,
    y: i32,
    width: i32,
    height: i32,
}

const NOTICE_FONT: &[u8] = include_bytes!("../../assets/JetBrainsMonoNL-Medium.ttf");
const SCREEN: u32 = 1;
const ACCESSIBILITY: u32 = 2;
const INPUT: u32 = 4;

extern "C" {
    fn al_permissions() -> u32;
    fn al_request_permission(permission: u32);
    fn al_setup(font_bytes: *const u8, font_len: usize) -> bool;
    fn al_listen() -> bool;
    fn al_focus(out: *mut WindowInfo) -> bool;
    fn al_present(info: *const WindowInfo, bytes: *const u8, len: usize);
    fn al_hide();
    fn al_recognize(id: u64, window: u32, pid: u32, context: *mut c_void) -> i32;
}

pub fn setup(_: &AppHandle) -> bool {
    unsafe { al_setup(NOTICE_FONT.as_ptr(), NOTICE_FONT.len()) }
}
pub fn listen() {
    runtime::listening(unsafe { al_listen() })
}

pub fn permissions() -> Permissions {
    let mask = unsafe { al_permissions() };
    Permissions {
        screen: mask & SCREEN != 0,
        accessibility: mask & ACCESSIBILITY != 0,
        input: mask & INPUT != 0,
    }
}

pub fn settings(kind: &str) -> Result<(), String> {
    let (permission, page) = match kind {
        "screen" => (SCREEN, "ScreenCapture"),
        "accessibility" => (ACCESSIBILITY, "Accessibility"),
        "input" => (INPUT, "ListenEvent"),
        _ => return Err(i18n::text(Notice::UnknownSetting).into()),
    };
    unsafe { al_request_permission(permission) };
    Command::new("/usr/bin/open")
        .arg(format!(
            "x-apple.systempreferences:com.apple.preference.security?Privacy_{page}"
        ))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn reveal_target(executable: &Path) -> &Path {
    executable
        .parent()
        .filter(|dir| dir.ends_with("Contents/MacOS"))
        .and_then(|dir| dir.ancestors().nth(2))
        .filter(|bundle| bundle.extension().is_some_and(|ext| ext == "app"))
        .unwrap_or(executable)
}

pub fn reveal_app() -> Result<(), String> {
    let executable = std::env::current_exe().map_err(|e| e.to_string())?;
    let status = Command::new("/usr/bin/open")
        .arg("-R")
        .arg(reveal_target(&executable))
        .status()
        .map_err(|e| e.to_string())?;
    if status.success() {
        Ok(())
    } else {
        Err(format!("open -R: {status}"))
    }
}

fn focus() -> Option<WindowInfo> {
    let mut info = WindowInfo::default();
    unsafe { al_focus(&mut info) }.then_some(info)
}

pub fn foreground() -> usize {
    focus().map_or(0, |i| i.id as usize)
}

pub fn target(window: usize) -> Result<Target, &'static str> {
    let p = permissions();
    if !p.screen || !p.accessibility || !p.input {
        return Err(i18n::text(Notice::MacPermissionsRequired));
    }
    let i = focus()
        .filter(|i| i.id != 0 && i.id as usize == window)
        .ok_or_else(|| i18n::text(Notice::MacNoForegroundWindow))?;
    Ok(Target {
        window,
        pid: i.pid,
        x: i.x,
        y: i.y,
        width: i.width,
        height: i.height,
        scale: 1.,
    })
}

pub fn render(_: &AppHandle, t: Option<Target>, frame: Frame) {
    let info = t
        .map(|v| WindowInfo {
            id: v.window as u32,
            pid: v.pid,
            x: v.x,
            y: v.y,
            width: v.width,
            height: v.height,
        })
        .unwrap_or_default();
    if let Ok(json) = serde_json::to_vec(&frame) {
        unsafe { al_present(&info, json.as_ptr(), json.len()) }
    }
}
pub fn hide(_: &AppHandle) {
    unsafe { al_hide() }
}

pub fn recognize(id: u64, t: Target) -> Result<Scan, &'static str> {
    let mut scan = Scan::default();
    if !runtime::scanning(id) {
        return Err(i18n::text(Notice::Cancelled));
    }
    match unsafe { al_recognize(id, t.window as u32, t.pid, (&raw mut scan).cast()) } {
        0 => Ok(scan),
        1 => Err(i18n::text(Notice::MacOsVersionRequired)),
        2 => Err(i18n::text(Notice::MacCaptureFailed)),
        _ => Err(i18n::text(Notice::MacVisionFailed)),
    }
}

#[no_mangle]
extern "C" fn al_input(kind: i32, side: u8, time: u64, chord: bool, x: i32, y: i32) -> bool {
    runtime::input(match kind {
        1 => Input::Down(side, time, chord),
        2 => Input::Up(side, time),
        3 => Input::Escape(true),
        4 => Input::Escape(false),
        5 => Input::Scroll,
        6 => Input::Click(x, y),
        _ => Input::Other,
    })
}
#[no_mangle]
extern "C" fn al_invalidated() {
    runtime::invalidate_if(|_, _| true)
}
#[no_mangle]
extern "C" fn al_running(id: u64) -> bool {
    runtime::scanning(id)
}

// 两个回调都在持有 Scan 的识别线程同步完成，像素指针不跨越回调。
#[no_mangle]
unsafe extern "C" fn al_pixels(out: *mut c_void, id: u64, bgra: *const u8, side: usize) {
    let bytes = std::slice::from_raw_parts(bgra, side * side * 4);
    if let Some(tones) = ToneMap::from_bgra(bytes, side, side, side * 4) {
        runtime::scan_tone(id, tones.surface());
        (*out.cast::<Scan>()).tones = tones;
    }
}

#[no_mangle]
unsafe extern "C" fn al_word(out: *mut c_void, s: *const c_char, x: f64, y: f64, w: f64, h: f64) {
    if let Some(rect) = Rect::vision(x, y, w, h) {
        (*out.cast::<Scan>()).words.push(Word {
            text: CStr::from_ptr(s).to_string_lossy().into_owned(),
            rect,
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reveals_only_the_running_app_bundle_or_executable() {
        let bundle = Path::new("/Applications/My App.app");
        assert_eq!(reveal_target(&bundle.join("Contents/MacOS/bin")), bundle);
        for path in [
            "/tmp/target/debug/applingo",
            "/tmp/Other.app/Contents/Resources/bin",
            "/tmp/Other/Contents/MacOS/bin",
        ] {
            assert_eq!(reveal_target(Path::new(path)), Path::new(path));
        }
    }
}
