import { useLayoutEffect, useState } from "react";

// Mounted for one scan session. Only a beam that was scanning can fade out.
export function Scanline({ scanning }: { scanning: boolean }) {
  const [visible, setVisible] = useState(scanning);

  useLayoutEffect(() => {
    if (scanning) {
      setVisible(true);
      return;
    }
    if (!visible) return;
    // A hidden beam won't emit animationend when reduced motion is enabled.
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const hide = () => setVisible(false);
    if (reduce.matches) {
      hide();
      return;
    }
    reduce.addEventListener("change", hide);
    return () => reduce.removeEventListener("change", hide);
  }, [scanning, visible]);

  if (!visible) return null;
  return (
    <div
      className={scanning ? "scanline" : "scanline is-fading"}
      onAnimationEnd={scanning ? undefined : () => setVisible(false)}
    />
  );
}
