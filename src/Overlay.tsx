import { useLayoutEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Scanline } from "./components/Scanline";
import { boxRevealDelay, computeOverlayMotion, OVERLAY_MOTION } from "./styles/tokens";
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
    left: `${r.x * 100}%`,
    top: `${r.y * 100}%`,
    width: `${r.w * 100}%`,
    height: `${r.h * 100}%`,
  };
}

export default function Overlay() {
  const [frame, setFrame] = useState<Frame>();
  useLayoutEffect(() => {
    const applyLocale = (code: string) => {
      const next = code === "zh-CN" ? "zh-CN" : "en";
      document.documentElement.dataset.locale = next;
      document.documentElement.lang = next;
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "applingo.locale" && event.newValue) {
        applyLocale(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);

    const frameSub = listen<Frame>("recognition", ({ payload }) => setFrame(payload));
    const localeSub = listen<string>("locale-changed", ({ payload }) => applyLocale(payload));
    void frameSub.then(() => invoke("overlay_ready", { id: 0, phase: "Idle" })).catch(() => {});
    return () => {
      window.removeEventListener("storage", onStorage);
      void frameSub.then((stop) => stop()).catch(() => {});
      void localeSub.then((stop) => stop()).catch(() => {});
    };
  }, []);

  useLayoutEffect(() => {
    if (frame?.sessionId) {
      void invoke("overlay_ready", { id: frame.sessionId, phase: frame.phase });
    }
  }, [frame]);

  if (!frame?.sessionId) return null;
  return <FrameView frame={frame} />;
}

function Spectrum({ phase }: { phase: Frame["phase"] }) {
  const active = phase === "Active";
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
      const { turns, level, glow } = computeOverlayMotion((end - start) / 1000, Math.max(0, now - end) / 1000);
      element.style.setProperty("--spectrum-angle", `${turns}turn`);
      element.style.setProperty("--spectrum-level", String(level));
      element.style.setProperty("--spectrum-glow", String(glow));
      request = requestAnimationFrame(draw);
    }

    function update() {
      cancelAnimationFrame(request);
      if (reduce.matches) {
        element.style.setProperty("--spectrum-level", String(OVERLAY_MOTION.reducedMotionOpacity));
        element.style.setProperty("--spectrum-glow", "0");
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

  return (
    <div ref={spectrum} className="spectrum" aria-hidden="true">
      <Scanline scanning={phase === "Scanning"} />
    </div>
  );
}

export function FrameView({ frame }: { frame: Frame }) {
  const active = frame.phase === "Active" && frame.labels.length > 0;

  return (
    <div className="overlay" key={frame.sessionId} data-tone={frame.surfaceTone}>
      {(frame.phase === "Scanning" || active) && <Spectrum phase={frame.phase} />}
      {active &&
        frame.labels.map(({ id, source, tone }) => (
          <span
            className="annotation"
            key={id}
            data-tone={tone}
            aria-hidden="true"
            style={{
              ...position(source),
              animationDelay: boxRevealDelay(source.y),
            }}
          />
        ))}
      {frame.toast && (
        <div className="notice" role="status" style={frame.toastRect ? position(frame.toastRect) : undefined}>
          {frame.toast}
        </div>
      )}
    </div>
  );
}
