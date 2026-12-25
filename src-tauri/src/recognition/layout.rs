use serde::Serialize;

pub const MAX_LABELS: usize = 80;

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

// 宽高采用逻辑点，矩形始终归一化。即使某行没有显示浮标也保留原文避让区。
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
        let w = (14.
            + text
                .chars()
                .map(|c| if c.is_ascii() { 7. } else { 12. })
                .sum::<f64>())
        .min(width)
            / width;
        let h = 18. / height;
        let below = source.y + source.h + 3. / height;
        let y = if below + h > 1. {
            source.y - h - 3. / height
        } else {
            below
        };
        let label = Rect {
            x: source.x.min(1. - w),
            y,
            w,
            h,
        };
        if y < 0.
            || lines.iter().any(|l| label.intersects(l.rect))
            || result.iter().any(|l| label.intersects(l.label))
        {
            continue;
        }
        result.push(Label {
            id,
            text: text.into(),
            source,
            label,
        });
        if result.len() == MAX_LABELS {
            break;
        }
    }
    result
}
