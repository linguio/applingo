import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");
const tokens = JSON.parse(readFileSync(resolve(root, "tokens/design-tokens.json"), "utf8"));

function hexToRgbTuple(hex) {
  const clean = hex.replace("#", "");
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hexToU32(hex) {
  return `0x${hex.replace("#", "").toUpperCase()}`;
}

function rustF64(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid Rust f64 literal: ${value}`);
  }
  return `${value}f64`;
}

function rgba(hex, alpha) {
  const [r, g, b] = hexToRgbTuple(hex);
  return `rgb(${r} ${g} ${b} / ${Math.round(alpha * 100)}%)`;
}

const ov = tokens.motion.overlay;
const stops = ov.gradientStops;

function spectrumCss(energy) {
  const [e0, e1, e2, e3] = energy;
  const seq = [e0, e1, e0, e2, e3, e0];
  return seq
    .map((color, idx) => {
      const pct = Math.round(stops[idx] * 100);
      return idx === 0 || idx === seq.length - 1 ? color : `${color} ${pct}%`;
    })
    .join(", ");
}

function themeVars(t) {
  const [e0, e1, e2, e3] = t.aiEnergy;
  return [
    `  --color-page: ${t.page};`,
    `  --color-surface: ${t.surface};`,
    `  --color-container: ${t.container};`,
    `  --color-hover: ${t.hover};`,
    `  --color-active: ${t.active};`,
    `  --color-text: ${t.text};`,
    `  --color-text-muted: ${t.textMuted};`,
    `  --color-text-subtle: ${t.textSubtle};`,
    `  --color-text-disabled: ${t.textDisabled};`,
    `  --color-border: ${t.border};`,
    `  --color-border-strong: ${t.borderStrong};`,
    `  --color-divider: ${t.divider};`,
    `  --color-primary: ${t.primary};`,
    `  --color-primary-hover: ${t.primaryHover};`,
    `  --color-on-primary: ${t.onPrimary};`,
    `  --color-primary-container: ${t.primaryContainer};`,
    `  --color-on-primary-container: ${t.onPrimaryContainer};`,
    `  --color-focus-ring: ${t.focusRing};`,
    `  --color-info: ${t.info};`,
    `  --color-info-surface: ${t.infoSurface};`,
    `  --color-info-border: ${t.infoBorder};`,
    `  --color-success: ${t.success};`,
    `  --color-success-surface: ${t.successSurface};`,
    `  --color-success-border: ${t.successBorder};`,
    `  --color-warning: ${t.warning};`,
    `  --color-warning-surface: ${t.warningSurface};`,
    `  --color-warning-border: ${t.warningBorder};`,
    `  --color-danger: ${t.danger};`,
    `  --color-danger-surface: ${t.dangerSurface};`,
    `  --color-danger-border: ${t.dangerBorder};`,
    `  --color-logo-tile: ${t.logoTile};`,
    `  --color-logo-tile-border: ${t.logoTileBorder};`,
    `  --color-logo-primary: ${t.logoPrimary};`,
    `  --color-logo-bubble: ${t.logoBubble};`,
    `  --color-logo-glyph: ${t.logoGlyph};`,
    `  --color-ai-1: ${e0};`,
    `  --color-ai-2: ${e1};`,
    `  --color-ai-3: ${e2};`,
    `  --color-ai-4: ${e3};`,
    `  --overlay-spectrum-colors: ${spectrumCss(t.aiEnergy)};`,
    `  --overlay-box-stroke: ${rgba(t.overlayBoxStroke, t.overlayBoxStrokeAlpha)};`,
    `  --overlay-box-fill: ${rgba(t.overlayBoxFill, t.overlayBoxFillAlpha)};`,
    `  --overlay-notice-bg: ${rgba(t.overlayNoticeBg, t.overlayNoticeBgAlpha)};`,
    `  --overlay-notice-fg: ${t.overlayNoticeFg};`,
    `  --overlay-notice-border: ${t.overlayNoticeBorder};`,
    `  --shadow-sm: ${t.shadowSm};`,
    `  --shadow-md: ${t.shadowMd};`,
    `  --shadow-lg: ${t.shadowLg};`,
    `  --color-backdrop: ${t.backdrop};`,
  ].join("\n");
}

const fontStack = `"${tokens.typography.latin}", ${tokens.typography.cjkFallback.join(", ")}`;
const [fp0, fp1, fp2] = ov.glowFalloffPx;
const [fa0, fa1, fa2, fa3] = ov.glowFalloffAlpha;

const css = `/* Generated from tokens/design-tokens.json via scripts/sync-tokens.mjs. Do not edit by hand. */

@font-face {
  font-family: "JetBrains Mono";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("/fonts/jetbrains-mono/JetBrainsMono-Regular.woff2") format("woff2");
}

@font-face {
  font-family: "JetBrains Mono";
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url("/fonts/jetbrains-mono/JetBrainsMono-Medium.woff2") format("woff2");
}

@font-face {
  font-family: "JetBrains Mono";
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url("/fonts/jetbrains-mono/JetBrainsMono-SemiBold.woff2") format("woff2");
}

@font-face {
  font-family: "JetBrains Mono";
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url("/fonts/jetbrains-mono/JetBrainsMono-Bold.woff2") format("woff2");
}

:root {
  --font-ui: ${fontStack};
${Object.entries(tokens.typography.size)
  .map(([k, v]) => `  --text-${k}: ${v};`)
  .join("\n")}
${Object.entries(tokens.space)
  .map(([k, v]) => `  --space-${k}: ${v};`)
  .join("\n")}
${Object.entries(tokens.radius)
  .map(([k, v]) => `  --radius-${k}: ${v};`)
  .join("\n")}
  --motion-fast: ${tokens.motion.fastMs}ms;
  --motion-base: ${tokens.motion.baseMs}ms;
  --motion-slow: ${tokens.motion.slowMs}ms;
  --motion-ease: ${tokens.motion.ease};
  --overlay-radius: ${ov.borderRadiusPx}px;
  --overlay-stroke-width: ${ov.strokeWidthPx}px;
  --overlay-glow-width: ${ov.glowWidthPx}px;
  --overlay-glow-falloff: rgb(0 0 0 / ${Math.round(fa0 * 100)}%) ${fp0}px, rgb(0 0 0 / ${Math.round(fa1 * 100)}%) ${fp1}px, rgb(0 0 0 / ${Math.round(fa2 * 100)}%) ${fp2}px, rgb(0 0 0 / ${Math.round(fa3 * 100)}%) ${ov.glowWidthPx}px;
  --overlay-box-radius: ${ov.boxCornerRadiusPx}px;
  --overlay-box-stroke-width: ${ov.boxStrokeWidthPx}px;
  --overlay-box-reveal-delay: ${ov.boxRevealDelayMs}ms;
  --overlay-box-reveal-wave: ${ov.boxRevealWaveMs}ms;
  --overlay-box-reveal-duration: ${ov.boxRevealDurationMs}ms;
  --overlay-notice-radius: ${ov.noticeCornerRadiusPx}px;
  --overlay-notice-duration: ${ov.noticeDurationMs}ms;
  --overlay-scan-stroke-opacity: ${ov.scanStrokeOpacity};
  --overlay-scan-glow-opacity: ${ov.scanGlowOpacity};
  --overlay-scanline-duration: ${ov.scanlineDurationSec}s;
  --overlay-scanline-fade-out: ${ov.scanlineFadeOutMs}ms;
  --overlay-scanline-ease: cubic-bezier(${ov.scanlineEase.join(", ")});
  --overlay-scanline-height: ${ov.scanlineHeightPx}px;
  --overlay-scanline-glow-height: ${ov.scanlineGlowHeightPx}px;
  --overlay-scanline-opacity: ${ov.scanlineOpacity};
  --overlay-scanline-glow-opacity: ${ov.scanlineGlowOpacity};
}

:root,
[data-tone="Light"] {
  color-scheme: light;
${themeVars(tokens.themes.light)}
}

:root[data-theme="dark"],
[data-tone="Dark"] {
  color-scheme: dark;
${themeVars(tokens.themes.dark)}
}
`;

const ts = `// Generated from tokens/design-tokens.json via scripts/sync-tokens.mjs. Do not edit by hand.

export const OVERLAY_MOTION = {
  fastTurnsPerSec: ${ov.fastTurnsPerSec},
  slowTurnsPerSec: ${ov.slowTurnsPerSec},
  settleDurationSec: ${ov.settleDurationSec},
  scanStrokeOpacity: ${ov.scanStrokeOpacity},
  activeStrokeOpacity: ${ov.activeStrokeOpacity},
  scanGlowOpacity: ${ov.scanGlowOpacity},
  activeGlowOpacity: ${ov.activeGlowOpacity},
  scanlineDurationSec: ${ov.scanlineDurationSec},
  scanlineFadeOutMs: ${ov.scanlineFadeOutMs},
  scanlineEase: [${ov.scanlineEase.join(", ")}],
  scanlineHeightPx: ${ov.scanlineHeightPx},
  scanlineGlowHeightPx: ${ov.scanlineGlowHeightPx},
  scanlineOpacity: ${ov.scanlineOpacity},
  scanlineGlowOpacity: ${ov.scanlineGlowOpacity},
  reducedMotionOpacity: ${ov.reducedMotionOpacity},
  boxRevealDelayMs: ${ov.boxRevealDelayMs},
  boxRevealWaveMs: ${ov.boxRevealWaveMs},
} as const;

export function boxRevealDelay(y: number) {
  const { boxRevealDelayMs, boxRevealWaveMs } = OVERLAY_MOTION;
  return \`\${boxRevealDelayMs + Math.round(Math.max(0, Math.min(1, y)) * boxRevealWaveMs)}ms\`;
}

// Matches recognition/motion.rs analytical smoothstep integral so frame drops never drift phase.
export function computeOverlayMotion(scanSeconds: number, activeSeconds: number) {
  const {
    fastTurnsPerSec: fast,
    slowTurnsPerSec: slow,
    settleDurationSec: duration,
    scanStrokeOpacity,
    activeStrokeOpacity,
    scanGlowOpacity,
    activeGlowOpacity,
  } = OVERLAY_MOTION;
  const u = Math.min(1, activeSeconds / duration);
  const smooth = u * u * (3 - 2 * u);
  const integral = u * u * u * (1 - 0.5 * u);
  const turns =
    fast * scanSeconds +
    duration * (fast * u - (fast - slow) * integral) +
    slow * Math.max(0, activeSeconds - duration);
  return {
    turns,
    level: scanStrokeOpacity - (scanStrokeOpacity - activeStrokeOpacity) * smooth,
    glow: scanGlowOpacity - (scanGlowOpacity - activeGlowOpacity) * smooth,
  };
}
`;

function rustOverlayStruct(t) {
  const [e0, e1, e2, e3] = t.aiEnergy;
  return `OverlayTokens {
    energy: [${hexToU32(e0)}, ${hexToU32(e1)}, ${hexToU32(e2)}, ${hexToU32(e3)}],
    box_stroke: ${hexToU32(t.overlayBoxStroke)},
    box_stroke_alpha: ${rustF64(t.overlayBoxStrokeAlpha)},
    box_fill: ${hexToU32(t.overlayBoxFill)},
    box_fill_alpha: ${rustF64(t.overlayBoxFillAlpha)},
    notice_bg: ${hexToU32(t.overlayNoticeBg)},
    notice_bg_alpha: ${rustF64(t.overlayNoticeBgAlpha)},
    notice_fg: ${hexToU32(t.overlayNoticeFg)},
    notice_border: ${hexToU32(t.overlayNoticeBorder)},
    border_radius: ${rustF64(ov.borderRadiusPx)},
    stroke_width: ${rustF64(ov.strokeWidthPx)},
    glow_width: ${rustF64(ov.glowWidthPx)},
    reduced_opacity: ${rustF64(ov.reducedMotionOpacity)},
    settle_duration: ${rustF64(ov.settleDurationSec)},
    gradient_stops: [${stops.map(rustF64).join(", ")}],
    glow_falloff_px: [${ov.glowFalloffPx.map(rustF64).join(", ")}],
    glow_falloff_alpha: [${ov.glowFalloffAlpha.map(rustF64).join(", ")}],
    box_corner_radius: ${rustF64(ov.boxCornerRadiusPx)},
    box_stroke_width: ${rustF64(ov.boxStrokeWidthPx)},
    box_reveal_delay_sec: ${rustF64(ov.boxRevealDelayMs / 1000)},
    box_reveal_wave_sec: ${rustF64(ov.boxRevealWaveMs / 1000)},
    box_reveal_duration_sec: ${rustF64(ov.boxRevealDurationMs / 1000)},
    notice_corner_radius: ${rustF64(ov.noticeCornerRadiusPx)},
    scanline_duration_sec: ${rustF64(ov.scanlineDurationSec)},
    scanline_fade_out_sec: ${rustF64(ov.scanlineFadeOutMs / 1000)},
    scanline_ease: [${ov.scanlineEase.map(rustF64).join(", ")}],
    scanline_height: ${rustF64(ov.scanlineHeightPx)},
    scanline_glow_height: ${rustF64(ov.scanlineGlowHeightPx)},
    scanline_opacity: ${rustF64(ov.scanlineOpacity)},
    scanline_glow_opacity: ${rustF64(ov.scanlineGlowOpacity)},
}`;
}

const rust = `// Generated from tokens/design-tokens.json via scripts/sync-tokens.mjs. Do not edit by hand.

pub const FAST_TURNS_PER_SEC: f64 = ${rustF64(ov.fastTurnsPerSec)};
pub const SLOW_TURNS_PER_SEC: f64 = ${rustF64(ov.slowTurnsPerSec)};
pub const SETTLE_DURATION_SEC: f64 = ${rustF64(ov.settleDurationSec)};
pub const SCAN_STROKE_OPACITY: f64 = ${rustF64(ov.scanStrokeOpacity)};
pub const ACTIVE_STROKE_OPACITY: f64 = ${rustF64(ov.activeStrokeOpacity)};
pub const SCAN_GLOW_OPACITY: f64 = ${rustF64(ov.scanGlowOpacity)};
pub const ACTIVE_GLOW_OPACITY: f64 = ${rustF64(ov.activeGlowOpacity)};
pub const REDUCED_MOTION_OPACITY: f64 = ${rustF64(ov.reducedMotionOpacity)};
pub const NOTICE_DURATION_MS: u64 = ${ov.noticeDurationMs};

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

const LIGHT_OVERLAY: OverlayTokens = ${rustOverlayStruct(tokens.themes.light)};

const DARK_OVERLAY: OverlayTokens = ${rustOverlayStruct(tokens.themes.dark)};

#[no_mangle]
pub extern "C" fn al_overlay_tokens(dark: bool) -> OverlayTokens {
    if dark {
        DARK_OVERLAY
    } else {
        LIGHT_OVERLAY
    }
}
`;

const outputs = [
  [resolve(root, "src/styles/tokens.css"), css],
  [resolve(root, "src/styles/tokens.ts"), ts],
  [resolve(root, "src-tauri/src/recognition/tokens.rs"), rust],
];

if (checkOnly) {
  let stale = false;
  for (const [path, expected] of outputs) {
    const actual = existsSync(path) ? readFileSync(path, "utf8") : "";
    if (actual !== expected) {
      console.error(`Out of sync: ${path}`);
      stale = true;
    }
  }
  if (stale) {
    console.error("Run `npm run tokens` to regenerate token artifacts.");
    process.exit(1);
  }
  console.log("All generated token artifacts are in sync.");
} else {
  mkdirSync(resolve(root, "src/styles"), { recursive: true });
  for (const [path, content] of outputs) {
    writeFileSync(path, content);
  }
  console.log("Synced tokens to CSS, TypeScript, and Rust.");
}
