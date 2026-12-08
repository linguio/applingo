import { useMemo, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type ResultRow = {
  "zh-CN": string;
  en: string;
  ja: string;
  key: string;
  sources: string[];
};

export type ResultsProgress = {
  filesDone: number;
  filesTotal: number;
  rowsFound: number;
};
export type ResultsDiagnostic = { source: string; message: string };
export type ExportFormat = "csv" | "jsonl";
export type ExportScope = "filtered" | "all";

type ResultsProps = {
  rows: ResultRow[];
  busy: boolean;
  progress: ResultsProgress;
  diagnostics: ResultsDiagnostic[];
  onCancel: () => void;
  onExport: (
    format: ExportFormat,
    scope: ExportScope,
    indices: number[] | null,
  ) => void;
};

const columns = [
  { key: "zh-CN", label: "简体中文", lang: "zh-CN" },
  { key: "en", label: "英语", lang: "en" },
  { key: "ja", label: "日语", lang: "ja" },
] as const;
const pageSize = 100;
const formats = ["csv", "jsonl"] as const;

export function Results({
  rows,
  busy,
  progress,
  diagnostics,
  onCancel,
  onExport,
}: ResultsProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.flatMap((row, index) =>
      !query ||
      columns.some(({ key }) => row[key].toLowerCase().includes(query))
        ? [index]
        : [],
    );
  }, [rows, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageIndex = Math.min(page, pageCount - 1);
  const percent = progress.filesTotal
    ? Math.round((100 * progress.filesDone) / progress.filesTotal)
    : 0;

  return (
    <Card aria-label="对照结果">
      <CardContent className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="min-w-36 flex-1"
            type="search"
            aria-label="搜索三列"
            placeholder="搜索简体中文、英语或日语"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
          {busy && (
            <Button variant="destructive" onClick={onCancel}>
              取消
            </Button>
          )}
          <div className="flex flex-wrap gap-2" role="group" aria-label="导出">
            {formats.map((format) => (
              <div className="flex gap-2" key={format}>
                <Button
                  variant="outline"
                  disabled={rows.length === 0}
                  onClick={() => onExport(format, "filtered", filtered)}
                >
                  {format.toUpperCase()}（筛选）
                </Button>
                <Button
                  variant="outline"
                  disabled={rows.length === 0}
                  onClick={() => onExport(format, "all", null)}
                >
                  {format.toUpperCase()}（全部）
                </Button>
              </div>
            ))}
          </div>
        </div>

        {(busy || progress.filesTotal > 0) && (
          <div className="grid gap-2" role="status">
            <span>
              {busy ? "扫描中" : "扫描完成"} · 文件 {progress.filesDone}/
              {progress.filesTotal} · {progress.rowsFound} 条
            </span>
            <Progress value={percent} aria-label="扫描进度" />
          </div>
        )}
        {diagnostics.length > 0 && (
          <Alert aria-label="诊断信息">
            <AlertDescription>
              <ul className="grid gap-1">
                {diagnostics.map((diagnostic, index) => (
                  <li className="break-all" key={index}>
                    {diagnostic.source} · {diagnostic.message}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
        <p className="text-sm text-muted-foreground">
          {rows.length === 0
            ? "暂无结果"
            : filtered.length
              ? "显示 " + filtered.length + " / " + rows.length + " 条"
              : "无匹配项"}
        </p>
        {pageCount > 1 && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={pageIndex === 0}
              onClick={() => setPage(pageIndex - 1)}
            >
              上一页
            </Button>
            <span>
              {pageIndex + 1} / {pageCount}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={pageIndex + 1 === pageCount}
              onClick={() => setPage(pageIndex + 1)}
            >
              下一页
            </Button>
          </div>
        )}
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead scope="col" key={column.key}>
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered
              .slice(pageIndex * pageSize, (pageIndex + 1) * pageSize)
              .map((index) => {
                const row = rows[index];
                return (
                  <TableRow key={row.sources[0] + ":" + row.key}>
                    {columns.map(({ key, lang }, columnIndex) => (
                      <TableCell
                        className="align-top whitespace-pre-wrap break-words"
                        key={key}
                      >
                        <span lang={lang}>{row[key]}</span>
                        {columnIndex === 0 && (
                          <Collapsible>
                            <CollapsibleTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={"资源 " + row.key + " 详情"}
                              >
                                详情
                              </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="text-xs break-all text-muted-foreground">
                              <dl>
                                <dt>Key</dt>
                                <dd>{row.key}</dd>
                                <dt>来源</dt>
                                {row.sources.map((source) => (
                                  <dd key={source}>{source}</dd>
                                ))}
                              </dl>
                            </CollapsibleContent>
                          </Collapsible>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
