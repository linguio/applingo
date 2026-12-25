use super::{bounds, foreground};
use crate::runtime::{self, Input};
use windows::Win32::{
    Foundation::*,
    System::LibraryLoader::GetModuleHandleW,
    UI::{Accessibility::*, Input::KeyboardAndMouse::*, WindowsAndMessaging::*},
};

unsafe extern "system" fn keyboard(code: i32, w: WPARAM, l: LPARAM) -> LRESULT {
    if code == HC_ACTION as i32 {
        let key = &*(l.0 as *const KBDLLHOOKSTRUCT);
        let vk = VIRTUAL_KEY(key.vkCode as u16);
        let down = matches!(w.0 as u32, WM_KEYDOWN | WM_SYSKEYDOWN);
        let event = match vk {
            VK_LMENU | VK_RMENU | VK_MENU => {
                let side = if vk == VK_RMENU { 2 } else { 1 };
                if down {
                    let chord = [
                        VK_CONTROL, VK_SHIFT, VK_LWIN, VK_RWIN, VK_LBUTTON, VK_RBUTTON, VK_MBUTTON,
                    ]
                    .iter()
                    .any(|k| GetAsyncKeyState(k.0 as i32) < 0);
                    Input::Down(side, key.time as u64, chord)
                } else {
                    Input::Up(side, key.time as u64)
                }
            }
            VK_ESCAPE => Input::Escape(down),
            VK_UP | VK_DOWN | VK_LEFT | VK_RIGHT | VK_NEXT | VK_PRIOR | VK_HOME | VK_END
            | VK_SPACE
                if down =>
            {
                Input::Scroll
            }
            _ => Input::Other,
        };
        if runtime::input(event) {
            return LRESULT(1);
        }
    }
    CallNextHookEx(None, code, w, l)
}

unsafe extern "system" fn mouse(code: i32, w: WPARAM, l: LPARAM) -> LRESULT {
    if code == HC_ACTION as i32 {
        let p = (*(l.0 as *const MSLLHOOKSTRUCT)).pt;
        match w.0 as u32 {
            WM_MOUSEWHEEL | WM_MOUSEHWHEEL => {
                runtime::input(Input::Scroll);
            }
            WM_LBUTTONDOWN | WM_RBUTTONDOWN | WM_MBUTTONDOWN | WM_XBUTTONDOWN => {
                runtime::input(Input::Click(p.x, p.y));
            }
            WM_LBUTTONUP | WM_RBUTTONUP | WM_MBUTTONUP | WM_XBUTTONUP => {
                runtime::input(Input::Other);
            }
            _ => {}
        }
    }
    CallNextHookEx(None, code, w, l)
}

unsafe extern "system" fn changed(
    _: HWINEVENTHOOK,
    event: u32,
    h: HWND,
    object: i32,
    child: i32,
    _: u32,
    _: u32,
) {
    if event == EVENT_SYSTEM_FOREGROUND {
        runtime::invalidate_if(|window, _| window != h.0 as usize || window != foreground());
    } else if object == 0 && child == 0 {
        runtime::invalidate_if(|window, t| {
            if window != h.0 as usize {
                return false;
            }
            if event != EVENT_OBJECT_LOCATIONCHANGE {
                return true;
            }
            let (Some(t), Some(r)) = (t, bounds(h)) else {
                return true;
            };
            (t.x, t.y, t.width, t.height) != (r.left, r.top, r.right - r.left, r.bottom - r.top)
        });
    }
}

pub fn listen() {
    std::thread::spawn(|| unsafe {
        let module = GetModuleHandleW(None).ok().map(Into::into);
        let key = SetWindowsHookExW(WH_KEYBOARD_LL, Some(keyboard), module, 0);
        let pointer = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse), module, 0);
        let events = [
            EVENT_SYSTEM_FOREGROUND,
            EVENT_SYSTEM_MOVESIZESTART,
            EVENT_SYSTEM_MINIMIZESTART,
            EVENT_OBJECT_DESTROY,
            EVENT_OBJECT_HIDE,
            EVENT_OBJECT_LOCATIONCHANGE,
        ]
        .map(|event| {
            SetWinEventHook(
                event,
                event,
                None,
                Some(changed),
                0,
                0,
                WINEVENT_OUTOFCONTEXT,
            )
        });
        let ready = key.is_ok() && pointer.is_ok() && events.iter().all(|e| !e.is_invalid());
        runtime::listening(ready);
        if ready {
            let mut msg = MSG::default();
            while GetMessageW(&mut msg, None, 0, 0).0 > 0 {
                let _ = TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
        for hook in events {
            let _ = UnhookWinEvent(hook);
        }
        for hook in [key, pointer].into_iter().flatten() {
            let _ = UnhookWindowsHookEx(hook);
        }
        runtime::listening(false);
    });
}
