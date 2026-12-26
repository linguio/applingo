use crate::{i18n, platform, recognition::*};
use serde::Serialize;
use std::{
    sync::{Mutex, OnceLock},
    thread,
    time::{Duration, Instant},
};
use tauri::{AppHandle, Emitter};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Target {
    pub window: usize,
    pub pid: u32,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    pub scale: f64,
}

impl Target {
    fn contains(self, x: i32, y: i32) -> bool {
        x >= self.x && x < self.x + self.width && y >= self.y && y < self.y + self.height
    }
}

#[derive(Default, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Frame {
    pub session_id: u64,
    pub phase: Phase,
    pub surface_tone: Tone,
    pub labels: Vec<Label>,
    pub toast: Option<String>,
    pub toast_rect: Option<Rect>,
}

#[derive(Default, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Permissions {
    pub screen: bool,
    pub accessibility: bool,
    pub input: bool,
}

#[derive(Default, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    session_id: u64,
    phase: Phase,
    shortcut: bool,
    overlay: bool,
    permissions: Permissions,
    ocr_checked: bool,
    language: Option<String>,
    fallback: bool,
}

#[derive(Default)]
struct State {
    session: Session,
    keys: Taps,
    status: Status,
    target: Option<Target>,
    surface_tone: Tone,
    native_ready: bool,
}

static APP: OnceLock<AppHandle> = OnceLock::new();
static STATE: std::sync::LazyLock<Mutex<State>> = std::sync::LazyLock::new(Default::default);

fn state() -> std::sync::MutexGuard<'static, State> {
    STATE.lock().unwrap_or_else(|e| e.into_inner())
}
fn app() -> &'static AppHandle {
    APP.get().expect("runtime initialized")
}

pub fn init(handle: &AppHandle) {
    let _ = APP.set(handle.clone());
    let ready = platform::setup(handle);
    let mut s = state();
    s.native_ready = ready;
    s.status.overlay = ready && cfg!(target_os = "macos");
    drop(s);
    #[cfg(target_os = "macos")]
    refresh_shortcut(platform::permissions());
    #[cfg(target_os = "windows")]
    platform::listen();
}

#[cfg(target_os = "macos")]
impl Status {
    fn update_permissions(&mut self, permissions: Permissions) -> bool {
        let was_allowed = self.permissions.accessibility && self.permissions.input;
        let allowed = permissions.accessibility && permissions.input;
        self.permissions = permissions;
        if !allowed {
            self.shortcut = false;
        }
        allowed && !was_allowed && !self.shortcut
    }
}

#[cfg(target_os = "macos")]
fn refresh_shortcut(permissions: Permissions) {
    // 先记录授权变化，再释放锁。listen 会回调 listening 并触发状态刷新。
    let should_listen = state().status.update_permissions(permissions);
    if should_listen {
        platform::listen();
    }
}

#[cfg(target_os = "windows")]
pub fn subscribed() {
    let mut s = state();
    s.status.overlay = s.native_ready;
    drop(s);
    changed();
}

pub fn listening(available: bool) {
    state().status.shortcut = available;
    changed();
}

fn changed() {
    let _ = app().emit_to("main", "runtime-changed", ());
}

#[tauri::command]
pub fn runtime_status() -> Status {
    let permissions = platform::permissions();
    #[cfg(target_os = "macos")]
    refresh_shortcut(permissions);
    let s = state();
    Status {
        phase: s.session.phase,
        session_id: s.session.id,
        #[cfg(target_os = "windows")]
        permissions,
        ..s.status.clone()
    }
}

#[tauri::command]
pub fn open_settings(kind: String) -> Result<(), String> {
    platform::settings(&kind)
}

pub enum Input {
    Down(u8, u64, bool),
    Up(u8, u64),
    Escape(bool),
    Scroll,
    Click(i32, i32),
    Other,
}

// 在系统回调内同步决定是否消费 Esc。捕获、识别和窗口操作都在锁外执行。
impl State {
    fn handle(&mut self, event: Input) -> (bool, bool) {
        let mut consume = false;
        let mut trigger = false;
        match event {
            Input::Down(side, time, chord) => self.keys.down(side, time, chord),
            Input::Up(side, time) => trigger = self.keys.up(side, time),
            other => {
                self.keys.interrupt();
                match other {
                    Input::Escape(down) => consume = self.session.escape(down),
                    Input::Scroll => {
                        self.session.cancel();
                    }
                    Input::Click(x, y) if self.target.is_none_or(|t| t.contains(x, y)) => {
                        self.session.cancel();
                    }
                    _ => {}
                }
            }
        }
        if trigger && self.session.cancel() {
            trigger = false;
        }
        (consume, trigger && self.status.overlay)
    }
}

pub fn input(event: Input) -> bool {
    let mut s = state();
    let was_active = s.session.phase != Phase::Idle;
    let (consume, start) = s.handle(event);
    if start {
        drop(s);
        let window = platform::foreground();
        let mut s = state();
        s.target = None;
        s.surface_tone = Tone::default();
        let id = s.session.start(window);
        drop(s);
        on_main(move || begin(id, window));
    } else if was_active && s.session.phase == Phase::Idle {
        let id = s.session.id;
        drop(s);
        clear(id);
    }
    consume
}

fn on_main(f: impl FnOnce() + Send + 'static) {
    let _ = app().run_on_main_thread(f);
}

pub fn invalidate_if(test: impl FnOnce(usize, Option<Target>) -> bool) {
    let mut s = state();
    if s.session.phase != Phase::Idle && test(s.session.window, s.target) {
        s.session.cancel();
        let id = s.session.id;
        drop(s);
        clear(id);
    }
}

fn current(id: u64, phase: Phase) -> bool {
    let s = state();
    s.session.id == id && s.session.phase == phase
}

fn clear(id: u64) {
    on_main(move || {
        if current(id, Phase::Idle) {
            platform::hide(app());
            changed();
        }
    });
}

fn fail(id: u64, message: &str) {
    let mut s = state();
    if s.session.id != id || !s.session.cancel() {
        return;
    }
    let target = s.target;
    let surface_tone = s.surface_tone;
    drop(s);
    platform::render(
        app(),
        target,
        Frame {
            session_id: id,
            surface_tone,
            toast: Some(message.into()),
            ..Default::default()
        },
    );
    changed();
    thread::spawn(move || {
        thread::sleep(Duration::from_millis(NOTICE_DURATION_MS));
        clear(id);
    });
}

pub fn scanning(id: u64) -> bool {
    current(id, Phase::Scanning)
}

// 首帧到达后即可校正扫描描边，不等待 OCR，也不重启当前动画。
pub fn scan_tone(id: u64, tone: Tone) {
    if tone == Tone::default() {
        return;
    }
    on_main(move || {
        let mut s = state();
        if s.session.id != id || s.session.phase != Phase::Scanning {
            return;
        }
        s.surface_tone = tone;
        let target = s.target;
        drop(s);
        platform::render(
            app(),
            target,
            Frame {
                session_id: id,
                phase: Phase::Scanning,
                surface_tone: tone,
                ..Default::default()
            },
        );
    });
}

fn begin(id: u64, window: usize) {
    if !scanning(id) {
        return;
    }
    platform::hide(app());
    let target = match platform::target(window) {
        Ok(t) => t,
        Err(e) => return fail(id, e),
    };
    {
        let mut s = state();
        if !s.session.scanning(id, window) {
            return;
        }
        s.target = Some(target);
    }
    platform::render(
        app(),
        Some(target),
        Frame {
            session_id: id,
            phase: Phase::Scanning,
            ..Default::default()
        },
    );
    changed();
    thread::spawn(move || {
        let start = Instant::now();
        let result = platform::recognize(id, target).map(|Scan { words, tones }| {
            let width = target.width as f64 / target.scale;
            let height = target.height as f64 / target.scale;
            let toast = {
                let s = state();
                s.status
                    .language
                    .as_ref()
                    .filter(|_| s.status.fallback)
                    .map(|tag| i18n::ocr_fallback(tag))
            };
            let occupied = toast
                .as_ref()
                .map(|_| words.iter().map(|v| v.rect).collect::<Vec<_>>());
            let mut labels = layout(words, width, height);
            tones.apply(&mut labels);
            let toast_rect = occupied.and_then(|mut rects| {
                rects.extend(labels.iter().map(|v| v.label));
                notice_space(width, height, &rects)
            });
            Frame {
                session_id: id,
                phase: Phase::Active,
                surface_tone: tones.surface(),
                labels,
                toast: toast.filter(|_| toast_rect.is_some()),
                toast_rect,
            }
        });
        if !scanning(id) {
            return;
        }
        thread::sleep(Duration::from_millis(500).saturating_sub(start.elapsed()));
        on_main(move || complete(id, target, result));
    });
}

#[cfg(target_os = "windows")]
pub fn language(tag: Option<String>, fallback: bool) {
    let mut s = state();
    s.status.language = tag;
    s.status.ocr_checked = true;
    s.status.fallback = fallback;
    drop(s);
    changed();
}

fn complete(id: u64, target: Target, result: Result<Frame, &'static str>) {
    if !scanning(id) {
        return;
    }
    if platform::target(target.window) != Ok(target) {
        let mut s = state();
        if s.session.scanning(id, target.window) {
            s.session.cancel();
            drop(s);
            clear(id);
        }
        return;
    }
    let frame = match result {
        Ok(frame) if !frame.labels.is_empty() => frame,
        Ok(_) => return fail(id, i18n::text(i18n::Notice::NoTextFound)),
        Err(e) => return fail(id, e),
    };
    let mut s = state();
    if !s.session.finish(id, target.window) {
        return;
    }
    drop(s);
    platform::render(app(), Some(target), frame);
    changed();
}

#[cfg(target_os = "windows")]
pub fn can_show(id: u64, phase: Phase) -> bool {
    let s = state();
    s.status.overlay
        && s.session.id == id
        && s.session.phase == phase
        && (phase == Phase::Idle || s.session.window == platform::foreground())
}

#[cfg(test)]
mod tests {
    use super::*;
    use Input::*;

    #[cfg(target_os = "macos")]
    #[test]
    fn shortcut_retries_once_per_grant_even_if_listening_fails() {
        let mut status = Status::default();
        let mut permissions = Permissions {
            accessibility: true,
            ..Default::default()
        };
        assert!(!status.update_permissions(permissions.clone()));
        permissions.input = true;
        assert!(status.update_permissions(permissions.clone()));
        assert!(!status.update_permissions(permissions.clone()));
        permissions.screen = true;
        assert!(!status.update_permissions(permissions.clone()));
        status.shortcut = true;
        permissions.accessibility = false;
        assert!(!status.update_permissions(permissions.clone()));
        assert!(!status.shortcut);
        permissions.accessibility = true;
        assert!(status.update_permissions(permissions));
    }

    fn double_tap(s: &mut State) -> bool {
        assert_eq!(s.handle(Down(1, 0, false)), (false, false));
        assert_eq!(s.handle(Up(1, 50)), (false, false));
        assert_eq!(s.handle(Down(2, 100, false)), (false, false));
        let (consumed, start) = s.handle(Up(2, 150));
        assert!(!consumed);
        start
    }

    #[test]
    fn toggle_clears_without_rescanning_until_next_pair() {
        let mut s = State::default();
        assert!(!double_tap(&mut s));
        s.status.overlay = true;
        assert!(double_tap(&mut s));
        let id = s.session.start(1);
        assert!(s.session.finish(id, 1));
        assert!(!double_tap(&mut s));
        assert_eq!(s.session.phase, Phase::Idle);
        assert!(double_tap(&mut s));
    }

    #[test]
    fn click_on_negative_monitor_and_scroll_invalidate_without_consuming() {
        let mut s = State {
            target: Some(Target {
                window: 3,
                pid: 2,
                x: -1920,
                y: 50,
                width: 800,
                height: 600,
                scale: 1.5,
            }),
            ..Default::default()
        };
        let id = s.session.start(3);
        assert!(s.session.finish(id, 3));
        assert_eq!(s.handle(Click(-1120, 100)), (false, false));
        assert_eq!(s.session.phase, Phase::Active);
        assert_eq!(s.handle(Click(-1919, 51)), (false, false));
        assert_eq!(s.session.phase, Phase::Idle);
        let id = s.session.start(3);
        assert_eq!(s.handle(Scroll), (false, false));
        assert!(!s.session.finish(id, 3));
        assert_eq!(s.handle(Escape(true)), (false, false));
    }

    #[test]
    fn frame_ipc_preserves_normalized_coordinates_and_session() {
        let frame = Frame {
            session_id: 42,
            phase: Phase::Active,
            surface_tone: Tone::Dark,
            labels: layout(
                vec![Word {
                    text: "Open".into(),
                    rect: Rect::pixels(40., 10., 60., 12., 400., 200.).unwrap(),
                }],
                400.,
                200.,
            ),
            toast: None,
            toast_rect: None,
        };
        let payload = serde_json::to_value(frame).unwrap();
        assert_eq!(payload["sessionId"], 42);
        assert_eq!(payload["phase"], "Active");
        assert_eq!(payload["surfaceTone"], "Dark");
        assert_eq!(payload["labels"][0]["tone"], "Light");
        assert_eq!(payload["labels"][0]["source"]["x"], 0.1);
        assert_eq!(payload["labels"][0]["text"], "Open");
    }
}
