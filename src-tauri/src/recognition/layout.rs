use super::Tone;
use serde::Serialize;

pub const MAX_LABELS: usize = 120;

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

impl Rect {
    pub fn pixels(x: f64, y: f64, w: f64, h: f64, width: f64, height: f64) -> Option<Self> {
        if ![x, y, w, h, width, height].iter().all(|n| n.is_finite()) || width <= 0. || height <= 0.
        {
            return None;
        }
        let left = (x / width).max(0.);
        let top = (y / height).max(0.);
        let right = ((x + w) / width).min(1.);
        let bottom = ((y + h) / height).min(1.);
        (right > left && bottom > top).then_some(Self {
            x: left,
            y: top,
            w: right - left,
            h: bottom - top,
        })
    }

    #[cfg(any(test, target_os = "macos"))]
    pub fn vision(x: f64, y: f64, w: f64, h: f64) -> Option<Self> {
        Self::pixels(x, 1. - y - h, w, h, 1., 1.)
    }

    pub fn intersects(self, b: Self) -> bool {
        self.x < b.x + b.w && b.x < self.x + self.w && self.y < b.y + b.h && b.y < self.y + self.h
    }

    fn union(self, b: Self) -> Self {
        let x = self.x.min(b.x);
        let y = self.y.min(b.y);
        Self {
            x,
            y,
            w: (self.x + self.w).max(b.x + b.w) - x,
            h: (self.y + self.h).max(b.y + b.h) - y,
        }
    }
}

#[derive(Clone)]
pub struct Word {
    pub text: String,
    pub rect: Rect,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Label {
    pub id: usize,
    pub text: String,
    pub source: Rect,
    pub label: Rect,
    pub tone: Tone,
}

// 回退语言提示只占用空白处，连没有生成标注的原文也要避让。
pub fn notice_space(width: f64, height: f64, occupied: &[Rect]) -> Option<Rect> {
    if width < 320. || height < 56. {
        return None;
    }
    let w = 288. / width;
    let h = 36. / height;
    let xs = [(1. - w) / 2., 1. - w - 12. / width, 12. / width];
    let ys = [10. / height, 1. - h - 10. / height];
    ys.into_iter()
        .flat_map(|y| xs.map(|x| Rect { x, y, w, h }))
        .find(|candidate| !occupied.iter().any(|r| candidate.intersects(*r)))
}

fn merge(mut words: Vec<Word>, aspect: f64) -> Vec<Word> {
    words.sort_by(|a, b| a.rect.y.total_cmp(&b.rect.y));
    let mut lines = Vec::new();
    while let Some(first) = words.first() {
        let base = first.rect;
        let (mut row, rest) = words.into_iter().partition::<Vec<_>, _>(|v| {
            let b = v.rect;
            (b.y + b.h / 2. - base.y - base.h / 2.).abs() <= 0.45 * base.h.min(b.h)
        });
        words = rest;
        row.sort_by(|a, b| a.rect.x.total_cmp(&b.rect.x));
        let mut row = row.into_iter();
        let mut line = row.next().unwrap();
        for next in row {
            let gap = (next.rect.x - line.rect.x - line.rect.w) * aspect;
            if gap <= 1.4 * line.rect.h.min(next.rect.h) {
                if gap > 0.08 * line.rect.h {
                    line.text.push(' ');
                }
                line.text.push_str(&next.text);
                line.rect = line.rect.union(next.rect);
            } else {
                lines.push(line);
                line = next;
            }
        }
        lines.push(line);
    }
    lines
}

// 宽高采用逻辑点，矩形始终归一化；当前阶段直接框选识别到的原文区域，不叠加文字浮标。
pub fn layout(words: Vec<Word>, width: f64, height: f64) -> Vec<Label> {
    if width < 40. || height < 24. {
        return vec![];
    }
    let lines = merge(words, width / height);
    let mut result: Vec<Label> = Vec::new();
    for (id, word) in lines.iter().enumerate() {
        let text = word.text.trim();
        if text.chars().filter(|c| c.is_alphanumeric()).take(2).count() < 2 {
            continue;
        }
        let source = word.rect;
        if result.iter().any(|l| source.intersects(l.source)) {
            continue;
        }
        result.push(Label {
            id,
            text: text.into(),
            source,
            label: source,
            tone: Tone::default(),
        });
        if result.len() == MAX_LABELS {
            break;
        }
    }
    result
}
