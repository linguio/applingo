import { useLayoutEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "./overlay.css";

type Rect = { x: number; y: number; w: number; h: number };
type Tone = "Light" | "Dark";
export type Frame = {
  sessionId: number;
  phase: "Idle" | "Scanning" | "Active";
  surfaceTone: Tone;
  labels: { id: number; text: string; source: Rect; label: Rect; tone: Tone }[];
  toast: string | null;
  toastRect: Rect | null;
};

function position(r: Rect) {
  return {
    left: r.x * 100 + "%", top: r.y * 100 + "%",
    width: r.w * 100 + "%", height: r.h * 100 + "%",
  };
}

export default function Overlay() {
  const [frame, setFrame] = useState<Frame>();
  useLayoutEffect(() => {
    const subscription = listen<Frame>("recognition", ({ payload }) => setFrame(payload));
    void subscription.then(() => invoke("overlay_ready", { id: 0, phase: "Idle" }));
    return () => { void subscription.then(stop => stop()); };
  }, []);

  useLayoutEffect(() => {
    if (frame?.sessionId) {
      void invoke("overlay_ready", { id: frame.sessionId, phase: frame.phase });
    }
  }, [frame]);

  if (!frame?.sessionId) return null;
  return <FrameView frame={frame} />;
}

const FAST = 0.34;
const SLOW = 0.11;
const DURATION = 2.4;

// 与 recognition/motion.rs 一致，对速度的 smoothstep 曲线求积分，掉帧也不累积误差。
function motion(scanSeconds: number, activeSeconds: number) {
  const u = Math.min(1, activeSeconds / DURATION);
  const smooth = u * u * (3 - 2 * u);
  const integral = u * u * u * (1 - 0.5 * u);
  const turns = FAST * scanSeconds + DURATION * (FAST * u - (FAST - SLOW) * integral)
    + SLOW * Math.max(0, activeSeconds - DURATION);
  return { turns, level: 1 - 0.22 * smooth };
}

function Spectrum({ active }: { active: boolean }) {
  const spectrum = useRef<HTMLDivElement>(null);
  const activeSince = useRef<number | null>(null);

  useLayoutEffect(() => {
    activeSince.current = active ? performance.now() : null;
  }, [active]);

  useLayoutEffect(() => {
    const element = spectrum.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let request = 0;

    function draw(now: number) {
      const end = Math.max(start, Math.min(now, activeSince.current ?? now));
      const { turns, level } = motion((end - start) / 1000, Math.max(0, now - end) / 1000);
      element.style.setProperty("--spectrum-angle", turns + "turn");
      element.style.setProperty("--spectrum-level", String(level));
      request = requestAnimationFrame(draw);
    }

    function update() {
      cancelAnimationFrame(request);
      if (reduce.matches) {
        element.style.setProperty("--spectrum-level", "0.8");
      } else {
        draw(performance.now());
      }
    }
    update();
    reduce.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(request);
      reduce.removeEventListener("change", update);
    };
  }, []);

  return <div ref={spectrum} className="spectrum" aria-hidden="true" />;
}

export function FrameView({ frame }: { frame: Frame }) {
  const active = frame.phase === "Active" && frame.labels.length > 0;

  return (
    <div className="overlay" key={frame.sessionId} data-tone={frame.surfaceTone}>
      {(frame.phase === "Scanning" || active) && <Spectrum active={active} />}
      {active && frame.labels.map(({ id, source, tone }, index) => (
        <span className="annotation" key={id} data-tone={tone} aria-hidden="true"
          style={{ ...position(source), animationDelay: (index % 8) * 14 + 80 + "ms" }} />
      ))}
      {frame.toast && (
        <div className="notice" role="status" style={frame.toastRect ? position(frame.toastRect) : undefined}>
          {frame.toast}
        </div>
      )}
    </div>
  );
}
