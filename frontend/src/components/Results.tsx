import { useMemo, useState } from "react";
import "./Results.css";

export type ResultRow = {
  language: string;
  key: string;
  text: string;
  source: string;
};

export type ResultsProgress = {
  filesDone: number;
  filesTotal: number;
  rowsFound: number;
};

export type ResultsDiagnostic = {
  source: string;
  message: string;
};

export type ExportFormat = "csv" | "jsonl";
export type ExportScope = "filtered" | "all";

export type ResultsProps = {
  rows: ResultRow[];
  busy: boolean;
  progress: ResultsProgress;
  diagnostics: ResultsDiagnostic[];
  onCancel: () => void;
  onExport: (
    format: ExportFormat,
    scope: ExportScope,
    rows: readonly ResultRow[],
  ) => void;
};

type GroupedRow = {
  key: string;
  source: string;
  byLanguage: Map<string, string>;
  /** First non-empty text seen for this key (reference / “原文”). */
  referenceText: string;
};

function normalizeLang(language: string): string {
  const trimmed = language.trim();
  return trimmed.length > 0 ? trimmed : "unknown";
}

function groupRows(rows: readonly ResultRow[]): {
  languages: string[];
  grouped: GroupedRow[];
} {
  const langSet = new Set<string>();
  const map = new Map<string, GroupedRow>();

  for (const row of rows) {
    const lang = normalizeLang(row.language);
    langSet.add(lang);

    const groupKey = `${row.key}\0${row.source}`;
    let group = map.get(groupKey);
    if (!group) {
      group = {
        key: row.key,
        source: row.source,
        byLanguage: new Map(),
        referenceText: row.text,
      };
      map.set(groupKey, group);
    }

    group.byLanguage.set(lang, row.text);
    if (!group.referenceText && row.text) {
      group.referenceText = row.text;
    }
  }

  const languages = [...langSet].sort((a, b) => {
    if (a === "unknown") return 1;
    if (b === "unknown") return -1;
    return a.localeCompare(b);
  });

  const grouped = [...map.values()].sort((a, b) => a.key.localeCompare(b.key));

  return { languages, grouped };
}

function filterGrouped(grouped: GroupedRow[], query: string): GroupedRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return grouped;

  return grouped.filter((row) => {
    if (
      row.key.toLowerCase().includes(q) ||
      row.source.toLowerCase().includes(q)
    )
      return true;
    if (row.referenceText.toLowerCase().includes(q)) return true;
    for (const text of row.byLanguage.values()) {
      if (text.toLowerCase().includes(q)) return true;
    }
    return false;
  });
}

function groupedToFlatRows(grouped: GroupedRow[]): ResultRow[] {
  const out: ResultRow[] = [];
  for (const g of grouped) {
    for (const [language, text] of g.byLanguage) {
      out.push({
        language,
        key: g.key,
        text,
        source: g.source,
      });
    }
  }
  return out;
}

function progressPercent(progress: ResultsProgress): number {
  if (progress.filesTotal <= 0) return 0;
  return Math.min(
    100,
    Math.round((progress.filesDone / progress.filesTotal) * 100),
  );
}

type DetailKey = string;

function detailId(key: string, source: string): DetailKey {
  return `${key}\0${source}`;
}

export function Results({
  rows,
  busy,
  progress,
  diagnostics,
  onCancel,
  onExport,
}: ResultsProps) {
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<Set<DetailKey>>(() => new Set());

  const { languages, grouped } = useMemo(() => groupRows(rows), [rows]);
  const filtered = useMemo(
    () =>
      filterGrouped(
        languages.includes(language)
          ? grouped.filter((row) => row.byLanguage.has(language))
          : grouped,
        search,
      ),
    [grouped, search, language, languages],
  );

  const toggleDetail = (id: DetailKey) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExport = (format: ExportFormat, scope: ExportScope) => {
    const exportRows =
      scope === "filtered" ? groupedToFlatRows(filtered) : [...rows];
    onExport(format, scope, exportRows);
  };

  const pageSize = 100;
  const pageIndex = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / pageSize) - 1),
  );
  const pct = progressPercent(progress);
  const hasRows = filtered.length > 0;

  return (
    <section className="results" aria-label="Search results">
      <div className="results__toolbar">
        <input
          type="search"
          className="results__search"
          placeholder="搜索 Key 或原文…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          aria-label="搜索 Key 或原文"
        />

        {busy ? (
          <button
            type="button"
            className="results__btn results__btn--destructive"
            onClick={onCancel}
          >
            取消
          </button>
        ) : null}

        <select
          aria-label="语言"
          value={languages.includes(language) ? language : ""}
          onChange={(event) => {
            setLanguage(event.target.value);
            setPage(0);
          }}
        >
          <option value="">全部语言</option>
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        <div className="results__export-group" role="group" aria-label="导出">
          <button
            type="button"
            className="results__btn"
            disabled={rows.length === 0}
            onClick={() => handleExport("csv", "filtered")}
          >
            CSV（筛选）
          </button>
          <button
            type="button"
            className="results__btn"
            disabled={rows.length === 0}
            onClick={() => handleExport("csv", "all")}
          >
            CSV（全部）
          </button>
          <button
            type="button"
            className="results__btn"
            disabled={rows.length === 0}
            onClick={() => handleExport("jsonl", "filtered")}
          >
            JSONL（筛选）
          </button>
          <button
            type="button"
            className="results__btn results__btn--primary"
            disabled={rows.length === 0}
            onClick={() => handleExport("jsonl", "all")}
          >
            JSONL（全部）
          </button>
        </div>
      </div>

      {busy || progress.filesTotal > 0 ? (
        <div
          className="results__progress"
          role="status"
          aria-live="polite"
          aria-busy={busy}
        >
          <div className="results__progress-label">
            <span>
              {busy ? "扫描中…" : "扫描完成"}
              {" · "}
              文件 {progress.filesDone}/{progress.filesTotal}
            </span>
            <span>已找到 {progress.rowsFound} 条</span>
          </div>
          <div className="results__progress-track" aria-hidden="true">
            <div
              className="results__progress-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      ) : null}

      {diagnostics.length > 0 ? (
        <ul className="results__diagnostics" aria-label="诊断信息">
          {diagnostics.map((d, i) => (
            <li key={`${d.source}-${i}`} className="results__diagnostic">
              <span className="results__diagnostic-source">{d.source}</span>
              <span>{d.message}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="results__meta">
        {hasRows
          ? `显示 ${filtered.length} / ${grouped.length} 个 Key`
          : rows.length === 0
            ? "暂无结果"
            : "无匹配项"}
      </p>

      {filtered.length > pageSize && (
        <div className="actions">
          <button
            disabled={pageIndex === 0}
            onClick={() => setPage(pageIndex - 1)}
          >
            上一页
          </button>
          <span>
            {pageIndex + 1} / {Math.ceil(filtered.length / pageSize)}
          </span>
          <button
            disabled={(pageIndex + 1) * pageSize >= filtered.length}
            onClick={() => setPage(pageIndex + 1)}
          >
            下一页
          </button>
        </div>
      )}
      <div className="results__table-wrap">
        {hasRows ? (
          <table className="results__table">
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">来源</th>
                {languages.map((lang) => (
                  <th key={lang} scope="col">
                    {lang}
                  </th>
                ))}
                <th scope="col">详情</th>
              </tr>
            </thead>
            <tbody>
              {filtered
                .slice(pageIndex * pageSize, (pageIndex + 1) * pageSize)
                .map((row) => {
                  const id = detailId(row.key, row.source);
                  const isOpen = expanded.has(id);
                  return (
                    <tr key={id}>
                      <td className="results__key">{row.key}</td>
                      <td className="results__source">{row.source}</td>
                      {languages.map((lang) => {
                        const text = row.byLanguage.get(lang);
                        return (
                          <td key={lang}>
                            {text !== undefined ? (
                              text
                            ) : (
                              <span className="results__unknown">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td>
                        <button
                          type="button"
                          className="results__detail-toggle"
                          aria-expanded={isOpen}
                          onClick={() => toggleDetail(id)}
                        >
                          {isOpen ? "收起" : "查看"}
                        </button>
                        {isOpen ? (
                          <dl className="results__detail">
                            <dt>Key</dt>
                            <dd>{row.key}</dd>
                            <dt>原文</dt>
                            <dd>{row.referenceText || "—"}</dd>
                            <dt>来源</dt>
                            <dd>{row.source}</dd>
                          </dl>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        ) : (
          <p className="results__empty">
            {rows.length === 0
              ? "开始扫描后结果将显示在此处。"
              : "调整搜索词以查看匹配的行。"}
          </p>
        )}
      </div>
    </section>
  );
}
