import { useLayoutEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Icon } from "./Icon";

const modes = { system: "跟随系统", light: "浅色", dark: "深色" };
type Mode = keyof typeof modes;

export function Appearance() {
  const [mode, setMode] = useState<Mode>(() => (document.documentElement.dataset.appearance as Mode) || "system");
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const root = document.documentElement;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.dataset.theme = mode === "system" ? (media.matches ? "dark" : "light") : mode;
    };
    root.dataset.appearance = mode;
    apply();
    if (mode === "system") media.addEventListener("change", apply);
    let current = true;
    if (isTauri()) {
      void getCurrentWindow().setTheme(mode === "system" ? null : mode).catch(() => {
        if (current) setError("标题栏外观同步失败");
      });
    }
    return () => {
      current = false;
      media.removeEventListener("change", apply);
    };
  }, [mode]);

  function choose(value: Mode) {
    setMode(value);
    setError("");
    try {
      localStorage.setItem("applingo.appearance", value);
    } catch {
      setError("无法保存外观，仅本次生效");
    }
  }

  return (
    <>
      <button className="settings" type="button" popoverTarget="appearance"
        aria-label={`外观设置，当前${modes[mode]}`} title="外观设置">
        <Icon name="settings" />
      </button>
      <div popover="auto" id="appearance">
        <fieldset>
          <legend>外观</legend>
          {(Object.keys(modes) as Mode[]).map(value => (
            <label key={value}>
              <input type="radio" className="sr-only" name="appearance" value={value}
                checked={mode === value} onChange={() => choose(value)} />
              {modes[value]}
              {mode === value && <Icon name="check" size={18} />}
            </label>
          ))}
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </div>
    </>
  );
}
