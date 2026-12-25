use super::*;
use windows::{
    core::w, Graphics::Imaging::BitmapPixelFormat, Storage::Streams::DataWriter,
    Win32::Graphics::Gdi::*,
};

// 离屏位图仅存在于内存中。即使 CI 未授权桌面捕获也能验证系统 OCR。
unsafe fn sample() -> Result<SoftwareBitmap> {
    let dc = CreateCompatibleDC(None);
    let mut pixels = std::ptr::null_mut();
    let info = BITMAPINFO {
        bmiHeader: BITMAPINFOHEADER {
            biSize: size_of::<BITMAPINFOHEADER>() as u32,
            biWidth: 600,
            biHeight: -200,
            biPlanes: 1,
            biBitCount: 32,
            ..Default::default()
        },
        ..Default::default()
    };
    let bmp = CreateDIBSection(Some(dc), &info, DIB_RGB_COLORS, &mut pixels, None, 0)?;
    let font = sample_font(-42);
    let prev = SelectObject(dc, bmp.into());
    let old_font = SelectObject(dc, font.into());
    pixels.write_bytes(255, 600 * 200 * 4);
    assert!(TextOutW(
        dc,
        60,
        50,
        &"Open Settings".encode_utf16().collect::<Vec<_>>()
    )
    .as_bool());
    let _ = GdiFlush();
    let writer = DataWriter::new()?;
    writer.WriteBytes(std::slice::from_raw_parts(pixels.cast(), 600 * 200 * 4))?;
    SelectObject(dc, old_font);
    SelectObject(dc, prev);
    let _ = DeleteObject(bmp.into());
    let _ = DeleteObject(font.into());
    let _ = DeleteDC(dc);
    SoftwareBitmap::CreateCopyFromBuffer(
        &writer.DetachBuffer()?,
        BitmapPixelFormat::Bgra8,
        600,
        200,
    )
}

unsafe fn sample_font(height: i32) -> HFONT {
    CreateFontW(
        height,
        0,
        0,
        0,
        400,
        0,
        0,
        0,
        DEFAULT_CHARSET,
        OUT_DEFAULT_PRECIS,
        CLIP_DEFAULT_PRECIS,
        ANTIALIASED_QUALITY,
        0,
        w!("Segoe UI"),
    )
}

#[test]
fn installed_ocr_recognizes_text_and_coordinates() -> Result<()> {
    unsafe { RoInitialize(RO_INIT_MULTITHREADED) }?;
    let result = (|| {
        if OcrEngine::AvailableRecognizerLanguages()?.Size()? == 0 {
            return Ok(());
        }
        let (engine, tag, fallback) = engine()?;
        let bitmap = unsafe { sample()? };
        let tones = sample_tones(&bitmap)?;
        assert_eq!(tones.surface(), crate::recognition::Tone::Light);
        let words = read(&bitmap, engine, || true)?;
        println!("OCR {tag} fallback={fallback}");
        assert_eq!(fallback, !tag.starts_with("en"));
        let mut text = String::new();
        for word in &words {
            println!("{} {:?}", word.text, word.rect);
            text.push_str(&word.text.to_lowercase());
        }
        assert!(text.replace(' ', "").contains("opensettings"));
        let first = words[0].rect;
        assert!((0.08..0.15).contains(&first.x) && (0.22..0.38).contains(&first.y));
        let labels = crate::recognition::layout(words, 600., 200.);
        assert_eq!(labels.len(), 1);
        assert_eq!(labels[0].label, labels[0].source);
        Ok(())
    })();
    unsafe { RoUninitialize() };
    result
}

#[test]
#[ignore = "需要交互式 Windows 桌面和 D3D11，仅捕获本测试创建的文字窗口"]
fn capture_own_fixture_window() -> Result<()> {
    use windows::Win32::UI::{HiDpi::*, WindowsAndMessaging::*};
    unsafe { RoInitialize(RO_INIT_MULTITHREADED) }?;
    unsafe {
        let dpi = SetThreadDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
        let before = GetForegroundWindow();
        let h = CreateWindowExW(
            WS_EX_APPWINDOW,
            w!("#32770"),
            w!("OCR"),
            WS_OVERLAPPEDWINDOW,
            60,
            60,
            600,
            200,
            None,
            None,
            None,
            None,
        )?;
        let label = CreateWindowExW(
            WINDOW_EX_STYLE::default(),
            w!("STATIC"),
            w!("Open Settings"),
            WS_CHILD | WS_VISIBLE,
            15,
            10,
            500,
            100,
            Some(h),
            None,
            None,
            None,
        )?;
        let font = sample_font(-52);
        SendMessageW(label, WM_SETFONT, Some(WPARAM(font.0 as usize)), None);
        let _ = ShowWindow(h, SW_SHOWNOACTIVATE);
        SetWindowPos(
            h,
            Some(HWND_TOPMOST),
            0,
            0,
            0,
            0,
            SWP_NOACTIVATE | SWP_NOSIZE | SWP_NOMOVE,
        )?;
        let _ = UpdateWindow(h);
        let overlay = CreateWindowExW(
            WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW,
            w!("STATIC"),
            w!(""),
            WS_POPUP,
            0,
            0,
            1,
            1,
            None,
            None,
            None,
            None,
        )?;
        let result = (|| -> Result<_> {
            let r = super::super::bounds(h).ok_or_else(|| windows::core::Error::from(E_FAIL))?;
            let t = Target {
                window: h.0 as usize,
                pid: std::process::id(),
                x: r.left,
                y: r.top,
                width: r.right - r.left,
                height: r.bottom - r.top,
                scale: GetDpiForWindow(h) as f64 / 96.,
            };
            println!("DWM {t:?}");
            let point = POINT {
                x: t.x + 50,
                y: t.y + 80,
            };
            std::thread::sleep(Duration::from_millis(280));
            let original = WindowFromPoint(point);
            println!("Initial hit {original:?}, label {label:?}");
            assert!(original == h || original == label);
            assert!(super::super::configure_overlay(overlay));
            SetLayeredWindowAttributes(overlay, COLORREF(0), 20, LWA_ALPHA)?;
            SetWindowPos(
                overlay,
                Some(HWND_TOPMOST),
                t.x,
                t.y,
                t.width,
                t.height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            )?;
            let mut actual = RECT::default();
            GetWindowRect(overlay, &mut actual)?;
            let mut affinity = 0;
            GetWindowDisplayAffinity(overlay, &mut affinity)?;
            let hit = WindowFromPoint(point);
            println!(
                "Overlay {overlay:?} {actual:?}, affinity={affinity}, hit={hit:?}, target={h:?}"
            );
            assert_eq!(actual, r);
            assert_eq!(affinity, WDA_EXCLUDEFROMCAPTURE.0);
            assert_eq!(hit, original);
            let bitmap = capture_frame(t, || true)?;
            println!("WGC {}x{}", bitmap.PixelWidth()?, bitmap.PixelHeight()?);
            assert_eq!(
                (bitmap.PixelWidth()?, bitmap.PixelHeight()?),
                (t.width, t.height)
            );
            let (engine, tag, _) = engine()?;
            println!("Language {tag}");
            sample_tones(&bitmap)?;
            read(&bitmap, engine, || true)
        })();
        let unchanged = before == GetForegroundWindow();
        DestroyWindow(overlay)?;
        DestroyWindow(h)?;
        let _ = DeleteObject(font.into());
        let _ = SetThreadDpiAwarenessContext(dpi);
        RoUninitialize();
        let words = result?;
        for word in &words {
            println!("{} {:?}", word.text, word.rect);
        }
        let text = words
            .iter()
            .map(|v| v.text.to_lowercase())
            .collect::<String>();
        assert!(text.replace(' ', "").contains("opensettings"));
        assert!(words
            .iter()
            .any(|v| v.text.eq_ignore_ascii_case("Open") && v.rect.x < 0.1 && v.rect.y > 0.15));
        assert!(unchanged);
        Ok(())
    }
}
