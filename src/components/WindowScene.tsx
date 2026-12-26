import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePreferences } from "../lib/preferences";
import { boxRevealDelay, computeOverlayMotion, OVERLAY_MOTION } from "../styles/tokens";
import { Icon } from "./Icon";
import { Scanline } from "./Scanline";
import { Button } from "./ui/primitives";

type SceneState = "idle" | "scanning" | "active";

export function WindowScene() {
  const { t } = usePreferences();
  const [scene, setScene] = useState<SceneState>("idle");
  const frameRef = useRef<HTMLDivElement>(null);
  const scanStartRef = useRef(0);
  const activeStartRef = useRef<number | null>(null);
  const timerRef = useRef<number>(0);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || scene !== "active") return;
    const { top, height } = frame.getBoundingClientRect();
    if (!height) return;
    const boxes = Array.from(frame.querySelectorAll<HTMLElement>(".scene-box"));
    const delays = boxes.map((box) => boxRevealDelay((box.getBoundingClientRect().top - top) / height));
    boxes.forEach((box, i) => {
      box.style.animationDelay = delays[i];
    });
  }, [scene]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || scene === "idle") {
      if (el) {
        el.style.removeProperty("--scene-angle");
        el.style.removeProperty("--scene-stroke");
        el.style.removeProperty("--scene-glow");
      }
      return;
    }

    if (scene === "scanning") {
      scanStartRef.current = performance.now();
      activeStartRef.current = null;
    } else if (scene === "active" && activeStartRef.current === null) {
      activeStartRef.current = performance.now();
    }

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const draw = (now: number) => {
      if (reduce.matches) {
        el.style.setProperty("--scene-angle", "0turn");
        el.style.setProperty("--scene-stroke", String(OVERLAY_MOTION.reducedMotionOpacity));
        el.style.setProperty("--scene-glow", "0");
        return;
      }
      const start = scanStartRef.current;
      const split = Math.max(start, Math.min(now, activeStartRef.current ?? now));
      const { turns, level, glow } = computeOverlayMotion(
        (split - start) / 1000,
        Math.max(0, now - split) / 1000,
      );
      el.style.setProperty("--scene-angle", `${turns}turn`);
      el.style.setProperty("--scene-stroke", String(level));
      el.style.setProperty("--scene-glow", String(glow));
      raf = requestAnimationFrame(draw);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      draw(performance.now());
    };

    sync();
    reduce.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      reduce.removeEventListener("change", sync);
    };
  }, [scene]);

  const togglePreview = () => {
    window.clearTimeout(timerRef.current);
    if (scene === "idle") {
      setScene("scanning");
      const roundTripMs = 2 * OVERLAY_MOTION.scanlineDurationSec * 1000;
      timerRef.current = window.setTimeout(() => setScene("active"), roundTripMs);
    } else {
      setScene("idle");
    }
  };

  const stateLabel =
    scene === "idle"
      ? t.sceneStateIdle
      : scene === "scanning"
        ? t.sceneStateScanning
        : t.sceneStateActive;

  return (
    <div className="scene-stage" data-scene={scene}>
      <div className="scene-topbar">
        <span className="scene-label">
          <Icon name="window" size={15} />
          <span>{t.sceneHeader}</span>
        </span>
        <div className="scene-controls">
          <span className="scene-state" data-scene={scene}>
            {stateLabel}
          </span>
          <Button variant="ghost" size="sm" onClick={togglePreview}>
            <Icon name={scene === "idle" ? "play" : "reset"} size={13} />
            <span>{scene === "idle" ? t.scenePreviewButton : t.sceneResetButton}</span>
          </Button>
        </div>
      </div>

      <div ref={frameRef} className="scene-window-wrap" data-scene={scene}>
        <div className="scene-window" aria-hidden="true">
          <div className="scene-win-bar">
            <span className="scene-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="scene-win-title">Preferences</span>
          </div>
          <div className="scene-win-body">
            <div className="scene-nav">
              <span className="scene-nav-item is-active">General</span>
              <span className="scene-nav-item">Appearance</span>
              <span className="scene-nav-item">Keyboard</span>
            </div>
            <div className="scene-content">
              <div className="scene-doc-title">
                <span className="scene-box">Preferences</span>
              </div>
              <div className="scene-doc-row">
                <div className="scene-doc-copy">
                  <span className="scene-box">Synchronize</span> <span>settings</span>
                </div>
                <span className="scene-pill-track is-on" />
              </div>
              <div className="scene-doc-row">
                <div className="scene-doc-copy">
                  <span className="scene-box">Appearance</span>
                </div>
                <span className="scene-select-chip">System</span>
              </div>
              <div className="scene-doc-row">
                <div className="scene-doc-copy">
                  <span className="scene-box">Accessibility</span>
                </div>
                <span className="scene-pill-track" />
              </div>
            </div>
          </div>
          {scene !== "idle" && <Scanline scanning={scene === "scanning"} />}
        </div>
      </div>

      <p className="scene-caption">{t.sceneCaption}</p>
    </div>
  );
}
