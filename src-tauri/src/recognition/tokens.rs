// Generated from tokens/design-tokens.json via scripts/sync-tokens.mjs. Do not edit by hand.

pub const FAST_TURNS_PER_SEC: f64 = 0.35f64;
pub const SLOW_TURNS_PER_SEC: f64 = 0.11f64;
pub const SETTLE_DURATION_SEC: f64 = 2.4f64;
pub const SCAN_STROKE_OPACITY: f64 = 1f64;
pub const ACTIVE_STROKE_OPACITY: f64 = 0.56f64;
pub const SCAN_GLOW_OPACITY: f64 = 0.62f64;
pub const ACTIVE_GLOW_OPACITY: f64 = 0.16f64;
pub const REDUCED_MOTION_OPACITY: f64 = 0.72f64;
pub const NOTICE_DURATION_MS: u64 = 1500;

#[repr(C)]
#[derive(Clone, Copy)]
pub struct OverlayTokens {
    pub energy: [u32; 4],
    pub box_stroke: u32,
    pub box_stroke_alpha: f64,
    pub box_fill: u32,
    pub box_fill_alpha: f64,
    pub notice_bg: u32,
    pub notice_bg_alpha: f64,
    pub notice_fg: u32,
    pub notice_border: u32,
    pub border_radius: f64,
    pub stroke_width: f64,
    pub glow_width: f64,
    pub reduced_opacity: f64,
    pub settle_duration: f64,
    pub gradient_stops: [f64; 6],
    pub glow_falloff_px: [f64; 3],
    pub glow_falloff_alpha: [f64; 4],
    pub box_corner_radius: f64,
    pub box_stroke_width: f64,
    pub box_reveal_delay_sec: f64,
    pub box_reveal_wave_sec: f64,
    pub box_reveal_duration_sec: f64,
    pub notice_corner_radius: f64,
    pub scanline_duration_sec: f64,
    pub scanline_fade_out_sec: f64,
    pub scanline_ease: [f64; 4],
    pub scanline_height: f64,
    pub scanline_glow_height: f64,
    pub scanline_opacity: f64,
    pub scanline_glow_opacity: f64,
}

const LIGHT_OVERLAY: OverlayTokens = OverlayTokens {
    energy: [0x4E7FFF, 0x62D5FD, 0xAA9AFC, 0x74B6FF],
    box_stroke: 0x2457BF,
    box_stroke_alpha: 0.78f64,
    box_fill: 0x2457BF,
    box_fill_alpha: 0.09f64,
    notice_bg: 0xFFFFFF,
    notice_bg_alpha: 0.95f64,
    notice_fg: 0x202124,
    notice_border: 0xD3DCE8,
    border_radius: 8f64,
    stroke_width: 3f64,
    glow_width: 22f64,
    reduced_opacity: 0.72f64,
    settle_duration: 2.4f64,
    gradient_stops: [0f64, 0.26f64, 0.42f64, 0.61f64, 0.81f64, 1f64],
    glow_falloff_px: [3f64, 9f64, 15f64],
    glow_falloff_alpha: [1f64, 0.52f64, 0.16f64, 0f64],
    box_corner_radius: 4f64,
    box_stroke_width: 1.5f64,
    box_reveal_delay_sec: 0.04f64,
    box_reveal_wave_sec: 0.16f64,
    box_reveal_duration_sec: 0.18f64,
    notice_corner_radius: 12f64,
    scanline_duration_sec: 0.55f64,
    scanline_fade_out_sec: 0.18f64,
    scanline_ease: [0.42f64, 0f64, 0.58f64, 1f64],
    scanline_height: 2f64,
    scanline_glow_height: 26f64,
    scanline_opacity: 0.88f64,
    scanline_glow_opacity: 0.26f64,
};

const DARK_OVERLAY: OverlayTokens = OverlayTokens {
    energy: [0x638BFF, 0x75D9FF, 0xB5A2FF, 0x88BAFF],
    box_stroke: 0xADC8FF,
    box_stroke_alpha: 0.82f64,
    box_fill: 0xADC8FF,
    box_fill_alpha: 0.11f64,
    notice_bg: 0x1B1E25,
    notice_bg_alpha: 0.95f64,
    notice_fg: 0xEDF1F8,
    notice_border: 0x3D4657,
    border_radius: 8f64,
    stroke_width: 3f64,
    glow_width: 22f64,
    reduced_opacity: 0.72f64,
    settle_duration: 2.4f64,
    gradient_stops: [0f64, 0.26f64, 0.42f64, 0.61f64, 0.81f64, 1f64],
    glow_falloff_px: [3f64, 9f64, 15f64],
    glow_falloff_alpha: [1f64, 0.52f64, 0.16f64, 0f64],
    box_corner_radius: 4f64,
    box_stroke_width: 1.5f64,
    box_reveal_delay_sec: 0.04f64,
    box_reveal_wave_sec: 0.16f64,
    box_reveal_duration_sec: 0.18f64,
    notice_corner_radius: 12f64,
    scanline_duration_sec: 0.55f64,
    scanline_fade_out_sec: 0.18f64,
    scanline_ease: [0.42f64, 0f64, 0.58f64, 1f64],
    scanline_height: 2f64,
    scanline_glow_height: 26f64,
    scanline_opacity: 0.88f64,
    scanline_glow_opacity: 0.26f64,
};

#[no_mangle]
pub extern "C" fn al_overlay_tokens(dark: bool) -> OverlayTokens {
    if dark {
        DARK_OVERLAY
    } else {
        LIGHT_OVERLAY
    }
}
