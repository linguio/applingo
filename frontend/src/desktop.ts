import type {
  ResultRow,
  ResultsDiagnostic,
  ResultsProgress,
} from "./components/Results";

export type App = {
  id: string;
  name: string;
  version: string;
  publisher: string;
  installLocation: string;
  classification: string;
};
type Selection = { roots: string[]; files: string[]; installLocation: string };
export type Status = {
  id: number;
  state: "running" | "succeeded" | "canceled" | "failed";
  progress: ResultsProgress;
  result: { rows: ResultRow[] | null; diagnostics: ResultsDiagnostic[] | null };
  error: string;
};

const runtimePath = "/wails/runtime.js";
type Runtime = {
  Call: { ByName(name: string, ...args: unknown[]): Promise<unknown> };
};
async function call<T>(method: string, ...args: unknown[]): Promise<T> {
  const runtime: Runtime = await import(/* @vite-ignore */ runtimePath);
  return (await runtime.Call.ByName(
    "github.com/linguio/applingo/internal/service/desktop.Service." + method,
    ...args,
  )) as T;
}

export const desktop = {
  listApps: (all: boolean) => call<App[]>("ListApps", all),
  resourceRoots: (id: string) => call<string[]>("ResourceRoots", id),
  pickRoot: () => call<string>("PickRoot"),
  pickFiles: () => call<string[] | null>("PickFiles"),
  startScan: (selection: Selection) => call<number>("StartScan", selection),
  status: (id: number) => call<Status>("ScanStatus", id),
  cancel: (id: number) => call<void>("CancelScan", id),
  save: (format: string, id: number, indices: number[] | null) =>
    call<string>("SaveExport", format, id, indices),
};
