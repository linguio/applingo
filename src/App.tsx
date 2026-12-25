import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Appearance } from "./components/Appearance";
import { BrandLogo, Icon, WindowIllustration } from "./components/Icon";

type AppInfo = { name: string; version: string; os: string; arch: string };
const platforms: Record<string, string> = { windows: "Windows", macos: "macOS" };
const permissions = { screen: "屏幕录制", accessibility: "辅助功能", input: "输入监控" };
type Permission = keyof typeof permissions;
type Runtime = {
  phase: "Idle" | "Scanning" | "Active";
  shortcut: boolean;
  overlay: boolean;
  ocrChecked: boolean;
  language: string | null;
  fallback: boolean;
  permissions: Record<Permission, boolean>;
};
const phases = { Idle: "就绪", Scanning: "识别中", Active: "框选中" };

export default function App() {
  const [info, setInfo] = useState<AppInfo>();
  const [runtime, setRuntime] = useState<Runtime>();
  const [error, setError] = useState("");
  const [status, setStatus] = useState("正在读取运行信息…");

  useEffect(() => {
    if (!isTauri()) {
      setStatus("浏览器预览 · 运行信息仅在桌面端可用");
      return;
    }
    invoke<AppInfo>("get_app_info")
      .then(setInfo)
      .catch(() => setStatus("无法读取桌面运行信息"));
    let revision = 0;
    const refresh = () => {
      const request = ++revision;
      invoke<Runtime>("runtime_status")
        .then(value => {
          if (request === revision) {
            setRuntime(value);
            setError("");
          }
        })
        .catch(() => {
          if (request === revision) {
            setRuntime(undefined);
            setError("无法读取识别服务状态");
          }
        });
    };
    const subscription = listen("runtime-changed", refresh);
    void subscription.then(refresh);
    window.addEventListener("focus", refresh);
    return () => {
      ++revision;
      window.removeEventListener("focus", refresh);
      void subscription.then(stop => stop());
    };
  }, []);

  const mac = info?.os === "macos";
  const key = mac ? "Option" : "Alt";
  const permissionKeys = Object.keys(permissions) as Permission[];
  const missing = mac && runtime ? permissionKeys.filter(k => !runtime.permissions[k]) : [];
  const blocked = missing.some(k => k !== "screen");
  const unavailable = Boolean(runtime && (!runtime.overlay || (!mac && !runtime.permissions.screen)));
  const settings = (kind: Permission | "language") => {
    invoke("open_settings", { kind }).catch(() => setError("请手动打开系统设置"));
  };

  const heroStatus = !runtime
    ? undefined
    : unavailable
      ? { text: "不可用", kind: "error" as const }
      : missing.length
        ? { text: "需授权", kind: "warning" as const }
        : !runtime.shortcut
          ? { text: "快捷键未启动", kind: "error" as const }
          : runtime.phase === "Idle"
            ? { text: "监听中", kind: "success" as const }
            : { text: phases[runtime.phase], kind: "active" as const };

  const ocrMissing = Boolean(!mac && runtime?.ocrChecked && !runtime.language);
  const ocrFallback = Boolean(!mac && runtime?.language && runtime.fallback);
  const barKind: "success" | "warning" | "error" | undefined = !runtime
    ? undefined
    : unavailable || !runtime.shortcut || ocrMissing
      ? "error"
      : missing.length || ocrFallback
        ? "warning"
        : "success";

  const barTitle = !runtime
    ? "正在检查桌面运行状态…"
    : unavailable
      ? "透明覆盖层或采集权限不可用"
      : blocked
        ? "需要系统授权以监听全局快捷键"
        : missing.length
          ? "需要屏幕录制权限以识别活动窗口"
          : !runtime.shortcut
            ? "全局快捷键监听未启动"
            : ocrMissing
              ? "缺少本地 OCR 语言包"
              : "整窗识别与全局快捷键已就绪";

  const barDetail = mac
    ? (missing.length ? "授权后请重启 AppLingo，使系统权限生效" : "屏幕录制、辅助功能与输入监控均已授权")
    : runtime?.language
      ? (runtime.fallback
        ? `本地 OCR：${runtime.language}（缺少英文语言包，已使用其他可用语言）`
        : `本地 OCR：${runtime.language}（英文语言包）`)
      : runtime?.ocrChecked
        ? "请在 Windows 语言设置中安装至少一个 OCR 语言包"
        : "正在检测 Windows 本地 OCR 语言包";

  return (
    <main className="shell">
      <header className="brand">
        <BrandLogo />
        <div className="brand-copy">
          <h1>{info?.name ?? "AppLingo"}</h1>
          <p lang="en">Learn the language of your apps.</p>
        </div>
        {info && <span className="version-pill">v{info.version}</span>}
        <Appearance />
      </header>

      <section className="bento" aria-label="核心能力">
        <article className="hero" aria-labelledby="hero-title">
          <div className="hero-top">
            <div className="hero-meta">
              <p className="eyebrow" lang="en">01 / WINDOW RECOGNITION</p>
              {heroStatus && (
                <span className="hero-badge" data-kind={heroStatus.kind} role="status">
                  {heroStatus.text}
                </span>
              )}
            </div>
            <h2 id="hero-title">让每个窗口<br />成为英语课堂。</h2>
            <p className="hero-sub">只识别当前活动的应用窗口。</p>
          </div>

          <div className="hero-foot">
            <div className="shortcut-block">
              <div className="keys">
                <kbd>{key}</kbd>
                <span className="times">× 2</span>
              </div>
              <p className="shortcut-title">双击唤醒</p>
              <p className="shortcut-hint">Esc 退出 · 冰雾流彩与识别框</p>
            </div>
            <WindowIllustration />
          </div>
        </article>

        <div className="bento-side">
          <article className="feature-card lavender">
            <div className="feature-head">
              <span className="feature-icon"><Icon name="sparkle" size={20} /></span>
              <h3>ACP AI Agent</h3>
            </div>
            <p>理解整个窗口的语境。</p>
            <span className="plan-pill">040 规划</span>
          </article>

          <article className="feature-card mint">
            <div className="feature-head">
              <span className="feature-icon"><Icon name="book" size={20} /></span>
              <h3>发音与词库</h3>
            </div>
            <p>在真实场景里积累英语。</p>
            <span className="plan-pill">050 规划</span>
          </article>
        </div>
      </section>

      <section className="status-bar" aria-live="polite" data-kind={barKind}>
        <span className="status-dot" data-kind={barKind}>
          <Icon name={barKind === "success" || !barKind ? "check" : mac ? "shield" : "scan"} size={17} />
        </span>
        <div className="status-copy">
          <h3>{barTitle}</h3>
          <p>{barDetail}</p>
        </div>
        <div className="status-actions">
          {info?.os === "windows" && (
            <button type="button" className="link" onClick={() => settings("language")}>
              语言设置 <Icon name="open" size={15} />
            </button>
          )}
          {mac && (
            <div className="permission-links">
              {permissionKeys.map(permission => {
                const granted = runtime?.permissions[permission];
                return (
                  <button key={permission} type="button" className="link" onClick={() => settings(permission)}>
                    {permissions[permission]}
                    <span data-kind={runtime && (granted ? "success" : "warning")}>
                      {runtime ? (granted ? "已授权" : "需授权") : "—"}
                    </span>
                    <Icon name="open" size={14} />
                  </button>
                );
              })}
            </div>
          )}
          <span className="platform-pill">
            {info ? `${platforms[info.os] ?? info.os} · ${info.arch}` : status}
          </span>
        </div>
      </section>

      {error && <p className="alert" role="alert">{error}</p>}

      <footer>
        <p>关闭窗口后在托盘运行 · 右键点击托盘图标即可退出</p>
        {info && <span className="tray" role="status">托盘运行</span>}
      </footer>
    </main>
  );
}
