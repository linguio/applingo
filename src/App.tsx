import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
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

export default function App() {
  const [info, setInfo] = useState<AppInfo>();
  const [status, setStatus] = useState("正在读取运行信息…");

  useEffect(() => {
    if (!isTauri()) {
      setStatus("浏览器预览 · 运行信息仅在桌面端可用");
      return;
    }
    invoke<AppInfo>("get_app_info")
      .then(setInfo)
      .catch(() => setStatus("无法读取桌面运行信息"));
  }, []);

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
          {modules.map(({ name, icon: Icon }) => (
            <li key={name}>
              <Card className="flex-row items-center gap-3 px-4 py-5">
                <span className="rounded-lg bg-muted p-2.5">
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="text-sm font-medium">{name}</span>
                <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-current opacity-60" />
                  待接入
                </span>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
        <Info size={16} className="shrink-0" aria-hidden />
        关闭窗口后，AppLingo 会在托盘中继续运行。右键点击托盘图标即可退出。
      </footer>
    </main>
  );
}
