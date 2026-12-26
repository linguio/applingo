#[cfg(test)]
mod tests;

use crate::{
    i18n::{self, Notice},
    recognition::{Rect, Scan, ToneMap, Word},
    runtime::{self, Target},
};
use std::{
    sync::mpsc,
    time::{Duration, Instant},
};
use windows::{
    core::{factory, Interface, Result, HSTRING},
    Foundation::TypedEventHandler,
    Globalization::Language,
    Graphics::{
        Capture::*,
        DirectX::{Direct3D11::IDirect3DDevice, DirectXPixelFormat},
        Imaging::{BitmapBufferAccessMode, BitmapPixelFormat, SoftwareBitmap},
    },
    Media::Ocr::OcrEngine,
    Win32::{
        Foundation::*,
        Graphics::{Direct3D::*, Direct3D11::*, Dxgi::IDXGIDevice},
        System::WinRT::{
            Direct3D11::CreateDirect3D11DeviceFromDXGIDevice,
            Graphics::Capture::IGraphicsCaptureItemInterop, *,
        },
    },
};

fn device() -> Result<IDirect3DDevice> {
    unsafe {
        let mut device = None;
        for driver in [D3D_DRIVER_TYPE_HARDWARE, D3D_DRIVER_TYPE_WARP] {
            if D3D11CreateDevice(
                None,
                driver,
                HMODULE::default(),
                D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                None,
                D3D11_SDK_VERSION,
                Some(&mut device),
                None,
                None,
            )
            .is_ok()
            {
                break;
            }
        }
        let dxgi: IDXGIDevice = device
            .ok_or_else(|| windows::core::Error::from(E_FAIL))?
            .cast()?;
        CreateDirect3D11DeviceFromDXGIDevice(&dxgi)?.cast()
    }
}

// 只取首帧。先停止采集并关闭帧池，再进入 OCR，取消期间不再创建新请求。
fn capture_frame(t: Target, valid: impl Fn() -> bool) -> Result<SoftwareBitmap> {
    let interop = factory::<GraphicsCaptureItem, IGraphicsCaptureItemInterop>()?;
    let item: GraphicsCaptureItem = unsafe { interop.CreateForWindow(HWND(t.window as _))? };
    let pool = Direct3D11CaptureFramePool::CreateFreeThreaded(
        &device()?,
        DirectXPixelFormat::B8G8R8A8UIntNormalized,
        1,
        // item.Size 可能包含不可见的调整大小边框。按 DWM 可见区分配，避免尾部填充干扰 OCR。
        windows::Graphics::SizeInt32 {
            Width: t.width,
            Height: t.height,
        },
    )?;
    let session = pool.CreateCaptureSession(&item)?;
    let _ = session.SetIsCursorCaptureEnabled(false);
    let (tx, rx) = mpsc::sync_channel(1);
    let token = pool.FrameArrived(&TypedEventHandler::new(move |_, _| {
        let _ = tx.try_send(());
        Ok(())
    }))?;
    let bitmap = (|| {
        if !valid() {
            return Err(E_ABORT.into());
        }
        session.StartCapture()?;
        let start = Instant::now();
        while rx.recv_timeout(Duration::from_millis(30)).is_err() {
            if !valid() || start.elapsed() > Duration::from_secs(3) {
                return Err(E_ABORT.into());
            }
        }
        let frame = pool.TryGetNextFrame()?;
        let size = frame.ContentSize()?;
        if !valid() || (size.Width - t.width).abs() > 2 || (size.Height - t.height).abs() > 2 {
            return Err(E_FAIL.into());
        }
        SoftwareBitmap::CreateCopyFromSurfaceAsync(&frame.Surface()?)?.join()
    })();
    let _ = pool.RemoveFrameArrived(token);
    let _ = session.Close();
    let _ = pool.Close();
    bitmap
}

fn engine() -> Result<(OcrEngine, String, bool)> {
    let english = Language::CreateLanguage(&HSTRING::from("en-US"))?;
    let engine = OcrEngine::TryCreateFromLanguage(&english)
        .or_else(|_| OcrEngine::TryCreateFromUserProfileLanguages())
        .or_else(|_| {
            OcrEngine::TryCreateFromLanguage(&OcrEngine::AvailableRecognizerLanguages()?.GetAt(0)?)
        })?;
    let tag = engine.RecognizerLanguage()?.LanguageTag()?.to_string();
    let fallback = tag.split('-').next() != Some("en");
    Ok((engine, tag, fallback))
}

pub(super) fn probe_language() {
    std::thread::spawn(|| {
        if unsafe { RoInitialize(RO_INIT_MULTITHREADED) }.is_ok() {
            report_language();
            unsafe { RoUninitialize() };
        }
    });
}

fn report_language() -> Option<OcrEngine> {
    match engine() {
        Ok((engine, tag, fallback)) => {
            runtime::language(Some(tag), fallback);
            Some(engine)
        }
        Err(_) => {
            runtime::language(None, false);
            None
        }
    }
}

fn read(
    bitmap: &SoftwareBitmap,
    engine: OcrEngine,
    running: impl Fn() -> bool,
) -> Result<Vec<Word>> {
    let (w, h) = (bitmap.PixelWidth()? as f64, bitmap.PixelHeight()? as f64);
    let op = engine.RecognizeAsync(bitmap)?;
    let start = Instant::now();
    while op.Status()?.0 == 0 {
        if !running() || start.elapsed() > Duration::from_secs(10) {
            let _ = op.Cancel();
            return Err(E_ABORT.into());
        }
        std::thread::sleep(Duration::from_millis(16));
    }
    let mut words = vec![];
    for line in op.GetResults()?.Lines()? {
        for word in line.Words()? {
            let r = word.BoundingRect()?;
            if let Some(rect) = Rect::pixels(
                r.X as f64,
                r.Y as f64,
                r.Width as f64,
                r.Height as f64,
                w,
                h,
            ) {
                words.push(Word {
                    text: word.Text()?.to_string(),
                    rect,
                });
            }
        }
    }
    Ok(words)
}

fn sample_tones(bitmap: &SoftwareBitmap) -> Result<ToneMap> {
    if bitmap.BitmapPixelFormat()? != BitmapPixelFormat::Bgra8 {
        return Err(E_FAIL.into());
    }
    let buffer = bitmap.LockBuffer(BitmapBufferAccessMode::Read)?;
    let plane = buffer.GetPlaneDescription(0)?;
    let reference = buffer.CreateReference()?;
    let access: IMemoryBufferByteAccess = reference.cast()?;
    let mut ptr = std::ptr::null_mut();
    let mut len = 0;
    unsafe { access.GetBuffer(&mut ptr, &mut len)? };
    if ptr.is_null()
        || plane.StartIndex < 0
        || plane.StartIndex as u32 >= len
        || plane.Width <= 0
        || plane.Height <= 0
        || plane.Stride <= 0
    {
        return Err(E_FAIL.into());
    }
    // 只在只读锁和内存引用存活时借用首平面。OCR 开始前释放锁。
    let bytes = unsafe { std::slice::from_raw_parts(ptr, len as usize) };
    ToneMap::from_bgra(
        &bytes[plane.StartIndex as usize..],
        plane.Width as usize,
        plane.Height as usize,
        plane.Stride as usize,
    )
    .ok_or_else(|| E_FAIL.into())
}

pub fn recognize(id: u64, target: Target) -> std::result::Result<Scan, &'static str> {
    unsafe { RoInitialize(RO_INIT_MULTITHREADED) }
        .map_err(|_| i18n::text(Notice::WinServiceStartFailed))?;
    let result = (|| {
        let engine = report_language().ok_or_else(|| i18n::text(Notice::WinOcrPackMissing))?;
        let bitmap = capture_frame(target, || {
            runtime::scanning(id) && super::target(target.window) == Ok(target)
        })
        .map_err(|_| i18n::text(Notice::WinCaptureFailed))?;
        if !runtime::scanning(id) {
            return Err(i18n::text(Notice::Cancelled));
        }
        let tones = sample_tones(&bitmap).unwrap_or_default();
        runtime::scan_tone(id, tones.surface());
        let words = read(&bitmap, engine, || runtime::scanning(id))
            .map_err(|_| i18n::text(Notice::WinOcrFailed))?;
        Ok(Scan { words, tones })
    })();
    unsafe { RoUninitialize() };
    result
}
