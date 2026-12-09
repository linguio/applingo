import { useState } from "react";
import { Button } from "@/components/ui/button";

const runtimePath = "/wails/runtime.js";

export function TrayMenu() {
  const [error, setError] = useState(false);

  async function activate(action: "open" | "quit") {
    try {
      const { Events } = await import(/* @vite-ignore */ runtimePath);
      await Events.Emit(`tray:${action}`);
    } catch (error) {
      console.error(error);
      setError(true);
    }
  }

  return (
    <div aria-label="AppLingo 托盘操作" className="grid h-screen content-start gap-1 overflow-auto rounded-xl border bg-card p-2 text-card-foreground">
      <Button type="button" variant="ghost" className="justify-start" onClick={() => void activate("open")}>
        打开
      </Button>
      <Button type="button" variant="ghost" className="justify-start" onClick={() => void activate("quit")}>
        退出
      </Button>
      {error && <span role="alert" className="text-xs text-destructive">操作失败，请重试</span>}
    </div>
  );
}
