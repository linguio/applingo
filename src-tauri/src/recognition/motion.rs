use super::tokens::{
    ACTIVE_GLOW_OPACITY, ACTIVE_STROKE_OPACITY, FAST_TURNS_PER_SEC, SCAN_GLOW_OPACITY,
    SCAN_STROKE_OPACITY, SETTLE_DURATION_SEC, SLOW_TURNS_PER_SEC,
};

// macOS precomputes Core Animation keyframes; Windows RAF uses the exact same analytical integral.
#[repr(C)]
#[derive(Clone, Copy)]
pub struct Motion {
    turns: f64,
    level: f64,
    glow: f64,
    speed: f64,
}

#[no_mangle]
pub extern "C" fn al_motion(active_seconds: f64) -> Motion {
    let duration = SETTLE_DURATION_SEC;
    let fast = FAST_TURNS_PER_SEC;
    let slow = SLOW_TURNS_PER_SEC;
    let u = (active_seconds / duration).clamp(0., 1.);
    let smooth = u * u * (3. - 2. * u);
    let integral = u * u * u * (1. - 0.5 * u);
    Motion {
        turns: duration * (fast * u - (fast - slow) * integral)
            + slow * (active_seconds - duration).max(0.),
        level: SCAN_STROKE_OPACITY - (SCAN_STROKE_OPACITY - ACTIVE_STROKE_OPACITY) * smooth,
        glow: SCAN_GLOW_OPACITY - (SCAN_GLOW_OPACITY - ACTIVE_GLOW_OPACITY) * smooth,
        speed: fast - (fast - slow) * smooth,
    }
}

#[cfg(test)]
mod tests {
    use super::super::tokens::{al_overlay_tokens, REDUCED_MOTION_OPACITY};
    use super::*;

    #[test]
    fn aurora_joins_scan_continuously_and_settles_without_pulsing() {
        let start = al_motion(0.);
        assert_eq!(
            (start.turns, start.level, start.glow, start.speed),
            (0., SCAN_STROKE_OPACITY, SCAN_GLOW_OPACITY, FAST_TURNS_PER_SEC)
        );
        let mut prev = start;
        for i in 1..=240 {
            let next = al_motion(i as f64 / 100.);
            let rate = (next.turns - prev.turns) * 100.;
            assert!(rate <= prev.speed + 1e-10 && rate >= next.speed - 1e-10);
            assert!(
                next.level <= prev.level && next.glow <= prev.glow && next.speed <= prev.speed
            );
            prev = next;
        }
        assert!(
            (prev.turns - SETTLE_DURATION_SEC * (FAST_TURNS_PER_SEC + SLOW_TURNS_PER_SEC) / 2.)
                .abs()
                < 1e-10
        );
        assert!((prev.level - ACTIVE_STROKE_OPACITY).abs() < 1e-10);
        assert!((prev.glow - ACTIVE_GLOW_OPACITY).abs() < 1e-10);
        let later = al_motion(12.4);
        assert_eq!(later.level, prev.level);
        assert_eq!(later.glow, prev.glow);
        assert!((later.turns - prev.turns - 10.0 * SLOW_TURNS_PER_SEC).abs() < 1e-10);
    }

    #[test]
    fn overlay_tokens_expose_light_and_dark_palettes() {
        let light = al_overlay_tokens(false);
        let dark = al_overlay_tokens(true);
        assert_ne!(light.energy, dark.energy);
        assert_ne!(light.box_stroke, dark.box_stroke);
        assert_eq!(light.reduced_opacity, REDUCED_MOTION_OPACITY);
        assert_eq!(dark.reduced_opacity, REDUCED_MOTION_OPACITY);
    }
}
