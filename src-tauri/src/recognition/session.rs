use serde::Serialize;

// 只记录修饰键侧别和时间。其他输入仅作为中断，不保留键值。
#[derive(Default)]
pub struct Taps {
    held: u8,
    current: Option<u64>,
    first: Option<u64>,
}

impl Taps {
    pub fn interrupt(&mut self) {
        self.current = None;
        self.first = None;
    }

    pub fn down(&mut self, side: u8, ms: u64, chord: bool) {
        if self.held != 0 || chord {
            self.interrupt()
        } else {
            self.current = Some(ms)
        }
        self.held |= side;
    }

    pub fn up(&mut self, side: u8, ms: u64) -> bool {
        let valid = self.held == side;
        self.held &= !side;
        let Some(start) = self
            .current
            .take()
            .filter(|&t| valid && ms.wrapping_sub(t) <= 250)
        else {
            self.interrupt();
            return false;
        };
        if self
            .first
            .take()
            .is_some_and(|t| start.wrapping_sub(t) <= 350)
        {
            return true;
        }
        self.first = Some(start);
        false
    }
}

#[derive(Default, Clone, Copy, PartialEq, Eq, Debug, Serialize, serde::Deserialize)]
pub enum Phase {
    #[default]
    Idle,
    Scanning,
    Active,
}

#[derive(Default)]
pub struct Session {
    pub id: u64,
    pub phase: Phase,
    pub window: usize,
    eating_escape: bool,
}

impl Session {
    pub fn start(&mut self, window: usize) -> u64 {
        self.id += 1;
        self.window = window;
        self.phase = Phase::Scanning;
        self.id
    }

    pub fn scanning(&self, id: u64, window: usize) -> bool {
        self.phase == Phase::Scanning && self.id == id && self.window == window
    }

    pub fn finish(&mut self, id: u64, window: usize) -> bool {
        if !self.scanning(id, window) {
            return false;
        }
        self.phase = Phase::Active;
        true
    }

    pub fn cancel(&mut self) -> bool {
        let active = self.phase != Phase::Idle;
        self.phase = Phase::Idle;
        self.window = 0;
        active
    }

    pub fn escape(&mut self, down: bool) -> bool {
        if !down {
            return std::mem::take(&mut self.eating_escape);
        }
        if !self.eating_escape {
            self.eating_escape = self.cancel();
        }
        self.eating_escape
    }
}
