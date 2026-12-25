use super::{Label, Rect, Word};
use serde::Serialize;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub enum Tone {
    #[default]
    Light,
    Dark,
}

#[derive(Default)]
pub struct Scan {
    pub words: Vec<Word>,
    pub tones: ToneMap,
}

// 仅在识别线程保留一张归一化亮度网格，布局翻转、合并后再按实际落点取样。
const SIDE: usize = 256;

#[derive(Default)]
pub struct ToneMap(Vec<u8>);

impl ToneMap {
    pub fn from_bgra(bytes: &[u8], width: usize, height: usize, stride: usize) -> Option<Self> {
        let row = width.checked_mul(4)?;
        if width == 0
            || stride < row
            || stride
                .checked_mul(height.checked_sub(1)?)?
                .checked_add(row)?
                > bytes.len()
        {
            return None;
        }
        let mut grid = Vec::with_capacity(SIDE * SIDE);
        for y in 0..SIDE {
            let offset = ((2 * y + 1) * height / (2 * SIDE)) * stride;
            for x in 0..SIDE {
                let i = offset + ((2 * x + 1) * width / (2 * SIDE)) * 4;
                let b = bytes[i] as u16;
                let g = bytes[i + 1] as u16;
                let r = bytes[i + 2] as u16;
                // sRGB 亮度近似，忽略未定义的窗口 alpha 通道。
                grid.push(((54 * r + 183 * g + 19 * b) >> 8) as u8);
            }
        }
        Some(Self(grid))
    }

    fn classify(samples: impl Iterator<Item = u8>) -> Tone {
        let mut balance = 0;
        for luma in samples {
            balance += if luma >= 140 { 1 } else { -1 };
        }
        if balance < 0 {
            Tone::Dark
        } else {
            Tone::Light
        }
    }

    pub fn surface(&self) -> Tone {
        // 向内取样以避开透明圆角、阴影和单像素系统边框。
        if self.0.is_empty() {
            return Tone::default();
        }
        Self::classify((6..SIDE - 6).flat_map(|i| {
            [
                self.0[3 * SIDE + i],
                self.0[(SIDE - 4) * SIDE + i],
                self.0[i * SIDE + 3],
                self.0[i * SIDE + SIDE - 4],
            ]
        }))
    }

    fn region(&self, rect: Rect) -> Tone {
        if self.0.is_empty() {
            return Tone::default();
        }
        let index = |n: f64| ((n * SIDE as f64) as usize).min(SIDE - 1);
        Self::classify((0..3).flat_map(|j| {
            let y = index(rect.y + rect.h * (j as f64 + 0.5) / 3.);
            (0..9).map(move |i| {
                let x = index(rect.x + rect.w * (i as f64 + 0.5) / 9.);
                self.0[y * SIDE + x]
            })
        }))
    }

    pub fn apply(&self, labels: &mut [Label]) {
        for item in labels {
            item.tone = self.region(item.source);
        }
    }
}
