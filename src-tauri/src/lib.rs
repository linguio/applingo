mod i18n;
#[cfg(target_os = "windows")]
#[path = "windows/mod.rs"]
mod platform;
#[cfg(target_os = "macos")]
#[path = "macos/mod.rs"]
mod platform;
mod recognition;
mod runtime;
use serde::Serialize;
use std::{
    env::consts::{ARCH, OS},
    sync::OnceLock,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, WindowEvent, Wry,
};

const APP_NAME: &str = "AppLingo";
const MAIN_WINDOW: &str = "main";
const SHOW: &str = "show";
const QUIT: &str = "quit";

struct TrayItems {
    show: MenuItem<Wry>,
    quit: MenuItem<Wry>,
}

static TRAY_ITEMS: OnceLock<TrayItems> = OnceLock::new();

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfo {
    name: &'static str,
    version: &'static str,
    os: &'static str,
    arch: &'static str,
}

#[tauri::command]
fn get_app_info() -> AppInfo {
    AppInfo {
        name: APP_NAME,
        version: env!("CARGO_PKG_VERSION"),
        os: OS,
        arch: ARCH,
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        let result = window
            .show()
            .and_then(|_| window.unminimize())
            .and_then(|_| window.set_focus());
        if let Err(error) = result {
            eprintln!("无法恢复主窗口: {error}");
        }
    }
}

fn should_restore(button: MouseButton, state: MouseButtonState) -> bool {
    button == MouseButton::Left && state == MouseButtonState::Up
}

fn create_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, SHOW, i18n::tray_show(), true, None::<&str>)?;
    let quit = MenuItem::with_id(app, QUIT, i18n::tray_quit(), true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;
    let _ = TRAY_ITEMS.set(TrayItems { show, quit });

    #[cfg(target_os = "macos")]
    let builder =
        TrayIconBuilder::new().icon_templated(tauri::include_image!("icons/tray-template.png"));
    #[cfg(not(target_os = "macos"))]
    let builder = TrayIconBuilder::new().icon(tauri::include_image!("icons/32x32.png"));

    builder
        .tooltip(APP_NAME)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            SHOW => show_main_window(app),
            QUIT => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button,
                button_state,
                ..
            } = event
            {
                if should_restore(button, button_state) {
                    show_main_window(tray.app_handle());
                }
            }
        })
        .build(app)?;
    Ok(())
}

#[tauri::command]
fn set_locale(app: AppHandle, locale: String) -> Result<(), String> {
    let resolved = i18n::set(&locale);
    if let Some(items) = TRAY_ITEMS.get() {
        items
            .show
            .set_text(i18n::tray_show())
            .map_err(|e| e.to_string())?;
        items
            .quit
            .set_text(i18n::tray_quit())
            .map_err(|e| e.to_string())?;
    }
    let _ = app.emit_to("overlay", "locale-changed", resolved.code());
    Ok(())
}

#[tauri::command]
fn relaunch_app(app: AppHandle) {
    app.request_restart();
}

#[tauri::command(async)]
fn reveal_app() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        platform::reveal_app()
    }
    #[cfg(not(target_os = "macos"))]
    {
        Err("Finder is only available on macOS".into())
    }
}

#[tauri::command]
fn overlay_ready(window: tauri::WebviewWindow, id: u64, phase: recognition::Phase) {
    #[cfg(target_os = "windows")]
    platform::show(window, id, phase);
    #[cfg(target_os = "macos")]
    let _ = (window, id, phase);
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            show_main_window(app);
        }))
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            set_locale,
            runtime::runtime_status,
            runtime::open_settings,
            reveal_app,
            relaunch_app,
            overlay_ready
        ])
        .setup(|app| {
            create_tray(app.handle())?;
            runtime::init(app.handle());
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == MAIN_WINDOW {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    if let Err(error) = window.hide() {
                        eprintln!("无法隐藏主窗口: {error}");
                    }
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("AppLingo 启动失败")
        .run(|_app, _event| {
            // macOS 从程序坞重新打开时，恢复已隐藏的主窗口。
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                show_main_window(_app);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{json, Value};

    #[test]
    fn app_info_matches_bundle_and_runtime() {
        let config: Value = serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        assert_eq!(config["version"], env!("CARGO_PKG_VERSION"));
        assert_eq!(
            serde_json::to_value(get_app_info()).unwrap(),
            json!({
                "name": config["productName"],
                "version": config["version"],
                "os": std::env::consts::OS,
                "arch": std::env::consts::ARCH
            })
        );
    }

    #[test]
    fn only_left_button_release_restores_window() {
        assert!(should_restore(MouseButton::Left, MouseButtonState::Up));
        assert!(!should_restore(MouseButton::Left, MouseButtonState::Down));
        assert!(!should_restore(MouseButton::Right, MouseButtonState::Up));
        assert!(!should_restore(MouseButton::Middle, MouseButtonState::Up));
    }
}
