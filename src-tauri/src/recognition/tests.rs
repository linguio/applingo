use super::*;

fn tap(keys: &mut Taps, side: u8, ms: u64, duration: u64) -> bool {
    keys.down(side, ms, false);
    keys.up(side, ms + duration)
}

#[test]
fn inclusive_deadlines_and_either_side() {
    for (a, b) in [(1, 1), (2, 2), (1, 2), (2, 1)] {
        let mut k = Taps::default();
        assert!(!tap(&mut k, a, 0, 250));
        assert!(tap(&mut k, b, 350, 250));
        assert!(!tap(&mut k, a, 610, 20));
    }
}

#[test]
fn interval_measured_from_down_and_long_presses_reset() {
    for (first, gap, second) in [(251, 300, 10), (240, 351, 10), (10, 200, 251)] {
        let mut k = Taps::default();
        assert!(!tap(&mut k, 1, 0, first));
        assert!(!tap(&mut k, 1, gap, second));
    }
}

#[test]
fn repeat_chord_and_intervening_input_break_sequence() {
    for case in 0..5 {
        let mut k = Taps::default();
        tap(&mut k, 1, 0, 15);
        if case == 0 {
            k.interrupt();
        }
        k.down(2, 60, case == 1);
        match case {
            2 => k.interrupt(),
            3 => k.down(2, 78, false),
            4 => {
                k.down(1, 80, false);
                assert!(!k.up(1, 95));
            }
            _ => {}
        }
        assert!(!k.up(2, 100));
    }
}

#[test]
fn esc_only_consumes_active_session_and_its_matching_release() {
    let mut s = Session::default();
    assert!(!s.escape(true));
    assert!(!s.escape(false));
    let a = s.start(10);
    assert!(s.escape(true));
    assert!(s.escape(true));
    assert!(s.escape(false));
    assert!(!s.finish(a, 10));
    assert_eq!(s.phase, Phase::Idle);
    let b = s.start(10);
    assert!(s.finish(b, 10));
    assert_eq!(s.phase, Phase::Active);
    assert!(s.escape(true));
    assert!(s.escape(false));
    assert!(!s.escape(true));
}

#[test]
fn old_jobs_cannot_replace_a_new_scan_or_a_different_window() {
    let mut s = Session::default();
    let a = s.start(7);
    assert!(s.cancel());
    let b = s.start(7);
    assert!(b > a);
    assert!(!s.finish(a, 7));
    assert!(!s.finish(b, 8));
    assert!(s.finish(b, 7));
    assert!(!s.finish(b, 7));
    assert!(s.cancel());
    assert!(!s.cancel());
}

fn word(text: &str, x: f64, y: f64, w: f64) -> Word {
    Word {
        text: text.into(),
        rect: Rect::pixels(x, y, w, 12., 400., 200.).unwrap(),
    }
}

#[test]
fn normalize_clip_flip_and_reject_empty() {
    assert_eq!(
        Rect::pixels(-20., 50., 120., 100., 400., 200.).unwrap(),
        Rect {
            x: 0.,
            y: 0.25,
            w: 0.25,
            h: 0.5
        }
    );
    assert_eq!(Rect::vision(0.25, 0.125, 0.5, 0.25).unwrap().y, 0.625);
    assert!(Rect::pixels(400., 0., 10., 10., 400., 200.).is_none());
    assert!(Rect::pixels(1., 1., 10., 10., 0., 200.).is_none());
    assert!(Rect::vision(f64::NAN, 0., 1., 1.).is_none());
}

#[test]
fn merge_nearby_words_in_reading_order_without_joining_columns() {
    let words = vec![
        word("file", 54., 11., 22.),
        word("Open", 10., 10., 40.),
        word("Save", 260., 10., 40.),
        word("!", 0., 100., 8.),
        word("a", 120., 150., 5.),
    ];
    let rows = layout(words.clone(), 400., 200.);
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].text, "Open file");
    assert_eq!(rows[1].text, "Save");
    assert_ne!(rows[0].id, rows[1].id);
    assert_eq!(rows, layout(words, 400., 200.));
    assert!(rows[0].label.y > rows[0].source.y + rows[0].source.h);
}

#[test]
fn bottom_flips_and_dense_text_is_never_painted_over() {
    let words = vec![
        word("First", 0., 0., 60.),
        word("Second", 0., 16., 60.),
        word("Last", 365., 185., 35.),
    ];
    let rows = layout(words.clone(), 400., 200.);
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[1].text, "Last");
    assert!(rows[1].label.y < rows[1].source.y);
    assert!(rows[1].label.x + rows[1].label.w <= 1.);
    for row in &rows {
        assert!(words.iter().all(|v| !row.label.intersects(v.rect)));
    }
}

#[test]
fn collision_is_two_dimensional_and_bounded() {
    let rows = layout(
        vec![
            word("Long label", 0., 0., 15.),
            word("Next label", 55., 0., 15.),
            word("Last label", 250., 0., 25.),
        ],
        400.,
        200.,
    );
    assert_eq!(rows.len(), 2);
    assert!(!rows[0].label.intersects(rows[1].label));
    let many = (0..200)
        .map(|i| Word {
            text: "Item".into(),
            rect: Rect::pixels(0., i as f64 * 50., 30., 10., 400., 10000.).unwrap(),
        })
        .collect();
    assert_eq!(layout(many, 400., 10000.).len(), MAX_LABELS);
}
