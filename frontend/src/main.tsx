import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Results } from "./components/Results";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldLabel } from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { desktop, type App, type Status } from "./desktop";
import { TrayMenu } from "./TrayMenu";
import "./style.css";

const emptyProgress = { filesDone: 0, filesTotal: 0, rowsFound: 0 };

function AppLingo() {
  const [all, setAll] = useState(false);
  const [apps, setApps] = useState<App[]>([]);
  const [appId, setAppId] = useState("");
  const [candidates, setCandidates] = useState<string[]>([]);
  const [roots, setRoots] = useState<string[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const [active, setActive] = useState<number>();
  const [starting, setStarting] = useState(false);
  const [progress, setProgress] = useState(emptyProgress);
  const [latest, setLatest] = useState<Status>();
  const [completed, setCompleted] = useState<Status>();
  const [message, setMessage] = useState("");
  const selected = apps.find((app) => app.id === appId);
  const busy = starting || active !== undefined;
  const fail = (error: unknown) => setMessage(String(error));

  useEffect(() => {
    let stale = false;
    desktop
      .listApps(all)
      .then((next) => {
        if (stale) return;
        setApps(next);
        setAppId((id) => (next.some((app) => app.id === id) ? id : ""));
      })
      .catch((error) => {
        if (!stale) fail(error);
      });
    return () => {
      stale = true;
    };
  }, [all]);

  useEffect(() => {
    let stale = false;
    if (appId)
      desktop
        .resourceRoots(appId)
        .then((next) => {
          if (!stale) setCandidates(next);
        })
        .catch((error) => {
          if (!stale) fail(error);
        });
    return () => {
      stale = true;
    };
  }, [appId]);

  useEffect(() => {
    if (active === undefined) return;
    let stale = false;
    let timer: number;
    async function poll(id: number) {
      try {
        const status = await desktop.status(id);
        if (stale) return;
        setProgress(status.progress);
        if (status.state === "running") {
          timer = window.setTimeout(() => void poll(id), 175);
          return;
        }
        setLatest(status);
        if (status.state === "succeeded") setCompleted(status);
        if (status.state === "canceled") setMessage("扫描已取消");
        if (status.state === "failed") setMessage(status.error);
        setActive(undefined);
      } catch (error) {
        if (!stale) {
          fail(error);
          setActive(undefined);
        }
      }
    }
    void poll(active);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [active]);

  return (
    <main className="mx-auto grid max-w-6xl gap-4 p-4">
      <Card>
        <CardContent>
          <fieldset disabled={busy} className="grid min-w-0 gap-3">
            <legend className="mb-3 font-semibold">应用资源</legend>
            <FieldLabel htmlFor="application">已安装应用</FieldLabel>
            <NativeSelect
              id="application"
              className="w-full"
              value={appId}
              onChange={(event) => {
                setCandidates([]);
                setRoots([]);
                setFiles([]);
                setMessage("");
                setAppId(event.target.value);
              }}
            >
              <NativeSelectOption value="">
                选择应用或手选路径
              </NativeSelectOption>
              {apps.map((app) => (
                <NativeSelectOption key={app.id} value={app.id}>
                  {app.name} {app.version}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldLabel>
              <Checkbox
                aria-label="显示全部应用"
                checked={all}
                disabled={busy}
                onCheckedChange={(checked) => {
                  setCandidates([]);
                  setRoots([]);
                  setFiles([]);
                  setAppId("");
                  setAll(checked === true);
                }}
              />
              显示全部应用
            </FieldLabel>
            <p className="text-sm text-muted-foreground break-all">
              安装位置 {selected?.installLocation || "未识别"}
            </p>
            {[...new Set([...candidates, ...roots])].map((path) => (
              <FieldLabel className="break-all" key={path}>
                <Checkbox
                  aria-label={path}
                  checked={roots.includes(path)}
                  disabled={busy}
                  onCheckedChange={(checked) =>
                    setRoots((current) =>
                      checked
                        ? [...new Set([...current, path])]
                        : current.filter((item) => item !== path),
                    )
                  }
                />
                {path}
              </FieldLabel>
            ))}
            {files.map((path) => (
              <FieldLabel className="break-all" key={path}>
                <Checkbox
                  aria-label={path}
                  checked
                  disabled={busy}
                  onCheckedChange={() =>
                    setFiles((current) =>
                      current.filter((item) => item !== path),
                    )
                  }
                />
                {path}
              </FieldLabel>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  void desktop
                    .pickRoot()
                    .then((path) => {
                      if (path)
                        setRoots((current) => [...new Set([...current, path])]);
                    })
                    .catch(fail)
                }
              >
                选择 locales 目录
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  void desktop
                    .pickFiles()
                    .then((paths) => {
                      if (paths)
                        setFiles((current) => [
                          ...new Set([...current, ...paths]),
                        ]);
                    })
                    .catch(fail)
                }
              >
                选择 .pak 文件
              </Button>
              <Button
                disabled={files.length + roots.length === 0}
                onClick={() => {
                  setMessage("");
                  setProgress(emptyProgress);
                  setStarting(true);
                  void desktop
                    .startScan({
                      roots,
                      files,
                      installLocation: selected?.installLocation ?? "",
                    })
                    .then(setActive)
                    .catch(fail)
                    .finally(() => setStarting(false));
                }}
              >
                确认范围并扫描
              </Button>
            </div>
          </fieldset>
        </CardContent>
      </Card>
      {message && (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <Results
        rows={completed?.result.rows ?? []}
        busy={busy}
        progress={
          !busy && latest?.state !== "succeeded" ? emptyProgress : progress
        }
        diagnostics={latest?.result.diagnostics ?? []}
        onCancel={() => {
          if (active !== undefined) void desktop.cancel(active).catch(fail);
        }}
        onExport={(format, _scope, indices) => {
          if (!completed?.result.rows) return;
          void desktop
            .save(format, completed.id, indices)
            .then((path) => {
              if (path) setMessage("已保存 " + path);
            })
            .catch(fail);
        }}
      />
    </main>
  );
}

const isTrayMenu = new URLSearchParams(window.location.search).get("view") === "tray";
document.documentElement.toggleAttribute("data-tray-window", isTrayMenu);
createRoot(document.getElementById("root")!).render(isTrayMenu ? <TrayMenu /> : <AppLingo />);
