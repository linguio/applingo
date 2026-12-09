import { Button } from "@/components/ui/button";

const runtimePath = "/wails/runtime.js";

export function TrayMenu() {
  async function quit() {
    const { Events } = await import(/* @vite-ignore */ runtimePath);
    await Events.Emit("tray:quit");
  }

  return (
    <div aria-label="AppLingo 托盘操作" className="grid h-screen rounded-md border bg-card p-[3px] text-card-foreground">
      <Button type="button" variant="ghost" size="sm" className="h-full justify-start px-2 font-normal" onClick={() => void quit().catch(console.error)}>
        退出 AppLingo
      </Button>
    </div>
  );
}
