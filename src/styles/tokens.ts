// Generated from tokens/design-tokens.json via scripts/sync-tokens.mjs. Do not edit by hand.

export const OVERLAY_MOTION = {
  fastTurnsPerSec: 0.35,
  slowTurnsPerSec: 0.11,
  settleDurationSec: 2.4,
  scanStrokeOpacity: 1,
  activeStrokeOpacity: 0.56,
  scanGlowOpacity: 0.62,
  activeGlowOpacity: 0.16,
  scanlineDurationSec: 0.55,
  scanlineFadeOutMs: 180,
  scanlineEase: [0.42, 0, 0.58, 1],
  scanlineHeightPx: 2,
  scanlineGlowHeightPx: 26,
  scanlineOpacity: 0.88,
  scanlineGlowOpacity: 0.26,
  reducedMotionOpacity: 0.72,
  boxRevealDelayMs: 40,
  boxRevealWaveMs: 160,
} as const;

export function boxRevealDelay(y: number) {
  const { boxRevealDelayMs, boxRevealWaveMs } = OVERLAY_MOTION;
  return `${boxRevealDelayMs + Math.round(Math.max(0, Math.min(1, y)) * boxRevealWaveMs)}ms`;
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
