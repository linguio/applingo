import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { BookAudio, Bot, Info, Keyboard, Layers, Monitor } from "lucide-react";
import { Card } from "@/components/ui/card";
import logo from "./assets/app-icon.png";

type AppInfo = {
  name: string;
  version: string;
  os: string;
  arch: string;
};

const modules = [
  { name: "全局快捷键", icon: Keyboard },
  { name: "透明覆盖层", icon: Layers },
  { name: "ACP AI Agent", icon: Bot },
  { name: "系统发音与词库", icon: BookAudio },
];

const platforms: Record<string, string> = { windows: "Windows", macos: "macOS" };

const permissions = { screen: "屏幕录制", accessibility: "辅助功能", input: "输入监控" };
type Runtime = {
  phase: "Idle" | "Scanning" | "Active";
  shortcut: boolean;
  overlay: boolean;
  ocrChecked: boolean;
  language: string | null;
  fallback: boolean;
  permissions: Record<keyof typeof permissions, boolean>;
};
const phases = { Idle: "就绪", Scanning: "识别中", Active: "标注中" };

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
        .then(value => { if (request === revision) setRuntime(value); })
        .catch(() => setError("无法读取识别服务状态"));
    };
    const subscription = listen("runtime-changed", refresh);
    void subscription.then(refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      void subscription.then(stop => stop());
    };
  }, []);

  const mac = info?.os === "macos";
  const missing = runtime && mac
    ? (Object.keys(permissions) as (keyof typeof permissions)[]).filter(key => !runtime.permissions[key])
    : [];
  const states = [
    runtime && (missing.some(k => k !== "screen") ? "需授权" : runtime.shortcut ? "监听中" : "未启动"),
    runtime && (!runtime.overlay ? "不可用" : !runtime.permissions.screen ? mac ? "需授权" : "不支持捕获" : phases[runtime.phase]),
  ];
  const settings = (kind: string) => {
    invoke("open_settings", { kind }).catch(() => setError("请手动打开系统设置"));
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-8 py-8 sm:gap-10">
      <header className="flex flex-wrap items-center gap-5">
        <img src={logo} alt="" className="size-20 rounded-[23%] shadow-sm" />
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">
              {info?.name ?? "AppLingo"}
            </h1>
            {info && (
              <span className="rounded-md border bg-card px-2 py-0.5 font-mono text-xs">
                v{info.version}
              </span>
            )}
          </div>
          <p lang="en" className="mt-1 text-muted-foreground">
            Learn the language of your apps.
          </p>
        </div>
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground sm:ml-auto">
          <Monitor size={16} aria-hidden />
          {info ? `${platforms[info.os] ?? info.os} · ${info.arch}` : status}
        </p>
      </header>

      <section aria-labelledby="modules">
        <h2 id="modules" className="mb-4 text-sm font-semibold">功能模块</h2>
        <ul className="grid gap-3 min-[600px]:grid-cols-2">
          {modules.map(({ name, icon: Icon }, index) => (
            <li key={name}>
              <Card className="flex-row items-center gap-3 px-4 py-5">
                <span className="rounded-lg bg-muted p-2.5">
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="text-sm font-medium">{name}</span>
                <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`size-1.5 rounded-full ${["监听中", "就绪", "识别中", "标注中"].includes(states[index] ?? "") ? "bg-teal-500" : "bg-current opacity-60"}`} />
                  {index < 2 ? states[index] ?? "—" : "待接入"}
                </span>
              </Card>
            </li>
          ))}
        </ul>
        {runtime && (
          <div className="mt-5 space-y-2 text-sm text-muted-foreground" aria-live="polite">
            <p>切换到目标窗口，轻按两次 <kbd className="rounded border bg-card px-1.5 text-foreground">{mac ? "Option" : "Alt"}</kbd> 识别原文，再按两次或按 Esc 清除。</p>
            {mac && (missing.length ? (
              <p>请在系统设置中允许下列权限后重新启动 AppLingo。
                {missing.map(key => <button type="button" className="ml-2 underline" key={key} onClick={() => settings(key)}>{permissions[key]}</button>)}
              </p>
            ) : <p>屏幕录制、辅助功能和输入监控均已授权。</p>)}
            {!mac && <p>本地 OCR · {runtime.language ?? (runtime.ocrChecked ? "请安装 OCR 语言包" : "正在检测语言包…")}
              {runtime.fallback && "（缺少英文包，已回退）"}
              <button type="button" className="ml-3 underline" onClick={() => settings("language")}>语言设置</button>
            </p>}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </section>

      <footer className="flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
        <Info size={16} className="shrink-0" aria-hidden />
        关闭窗口后，AppLingo 会在托盘中继续运行。右键点击托盘图标即可退出。
      </footer>
    </main>
  );
}
