// macOS 预计算 Core Animation 关键帧，Windows 的 RAF 使用相同的解析积分。
#[repr(C)]
pub struct Motion {
    turns: f64,
    level: f64,
    speed: f64,
}

#[no_mangle]
pub extern "C" fn al_motion(active_seconds: f64) -> Motion {
    const DURATION: f64 = 2.4;
    const FAST: f64 = 0.34;
    const SLOW: f64 = 0.11;
    let u = (active_seconds / DURATION).clamp(0., 1.);
    let smooth = u * u * (3. - 2. * u);
    let integral = u * u * u * (1. - 0.5 * u);
    Motion {
        turns: DURATION * (FAST * u - (FAST - SLOW) * integral)
            + SLOW * (active_seconds - DURATION).max(0.),
        level: 1. - 0.22 * smooth,
        speed: FAST - (FAST - SLOW) * smooth,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn aurora_joins_scan_continuously_and_settles_without_pulsing() {
        let start = al_motion(0.);
        assert_eq!((start.turns, start.level, start.speed), (0., 1., 0.34));
        let mut prev = start;
        for i in 1..=240 {
            let next = al_motion(i as f64 / 100.);
            let rate = (next.turns - prev.turns) * 100.;
            assert!(rate <= prev.speed + 1e-10 && rate >= next.speed - 1e-10);
            assert!(next.level <= prev.level && next.speed <= prev.speed);
            prev = next;
        }
        assert!((prev.turns - 2.4 * (0.34 + 0.11) / 2.).abs() < 1e-10);
        assert!((prev.level - 0.78).abs() < 1e-10);
        let later = al_motion(12.4);
        assert_eq!(later.level, prev.level);
        assert!((later.turns - prev.turns - 1.1).abs() < 1e-10);
    }
}
