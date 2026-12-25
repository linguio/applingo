import { useLayoutEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "./overlay.css";

type Rect = { x: number; y: number; w: number; h: number };
export type Frame = {
  sessionId: number;
  phase: "Idle" | "Scanning" | "Active";
  labels: { id: number; text: string; source: Rect; label: Rect }[];
  toast: string | null;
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

export function FrameView({ frame }: { frame: Frame }) {
  const spectrum = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // 调整当前动画的播放速率，保留扫描结束时的角度。
    for (const animation of spectrum.current?.getAnimations() ?? []) {
      if (animation instanceof CSSAnimation && animation.animationName === "sweep") {
        animation.updatePlaybackRate(frame.phase === "Active" ? 0.5 : 1);
      }
    }
  }, [frame.phase, frame.sessionId]);

  return (
    <div className="overlay" key={frame.sessionId} data-phase={frame.phase}>
      {frame.phase !== "Idle" && <div ref={spectrum} className="spectrum" aria-hidden="true" />}
      {frame.labels.map(({ id, text, label, source }, index) => (
        <div className="annotation" key={id} style={{ animationDelay: (index % 8) * 16 + 100 + "ms" }}>
          <i style={position(source)} />
          <span style={position(label)}>{text}</span>
        </div>
      ))}
      {frame.toast && <div className="notice" role="status">{frame.toast}</div>}
    </div>
  );
}
