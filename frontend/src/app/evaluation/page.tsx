"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import ComparisonPlayground from "@/components/CompareModel";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/* ---------- types ---------- */

type Mode = "base" | "rag" | "fine_tuning" | "rag_fine_tuning";
type Metric = "accuracy" | "faithfulness" | "latency" | "total_tokens";
type Period = "7d" | "30d" | "custom";

type MetricValues = {
  count: number;
  accuracy: number | null;
  faithfulness: number | null;
  latency: number | null;
  total_tokens: number | null;
};

type SummaryRow = MetricValues & {
  date?: string;
  model_name: string;
  model_type: string;
  judge_model?: string | null;
  evaluation_version?: string | null;
};

type Summary = {
  total_evaluations: number;
  successful_evaluations: number;
  failed_evaluations: number;
  models: SummaryRow[];
  daily: SummaryRow[];
};

type HistoryRow = {
  id: number;
  created_at: string;
  model_name: string;
  model_type: string;
  question: string;
  accuracy: number | null;
  latency: number | null;
  status: string;
};

/* ---------- constants ---------- */

const MODE_LABEL: Record<string, string> = {
  base: "Base LLM",
  rag: "RAG",
  fine_tuning: "Fine-tuning",
  rag_fine_tuning: "RAG + FT",
};

const EXPERIMENTS: {
  id: string;
  label: string;
  baseline: Mode;
  candidate: Mode;
  gainTitle: string;
  gainCaption: string;
}[] = [
  {
    id: "base-rag",
    label: "Base + RAG",
    baseline: "base",
    candidate: "rag",
    gainTitle: "RAG Improvement",
    gainCaption: "Base 대비 RAG",
  },
  {
    id: "base-ft",
    label: "Base + Fine-tuning",
    baseline: "base",
    candidate: "fine_tuning",
    gainTitle: "Fine-tuning Improvement",
    gainCaption: "Base 대비 Fine-tuning",
  },
  {
    id: "base-ragft",
    label: "Base + RAG + FT",
    baseline: "base",
    candidate: "rag_fine_tuning",
    gainTitle: "RAG + FT Improvement",
    gainCaption: "Base 대비 RAG + FT",
  },
  {
    id: "rag-ragft",
    label: "RAG + RAG·FT",
    baseline: "rag",
    candidate: "rag_fine_tuning",
    gainTitle: "Fine-tuning Gain",
    gainCaption: "RAG 대비 RAG + FT",
  },
];

const METRIC_TABS: { id: Metric; label: string }[] = [
  { id: "accuracy", label: "Accuracy" },
  { id: "faithfulness", label: "Faithfulness" },
  { id: "latency", label: "Latency" },
  { id: "total_tokens", label: "Tokens" },
];

const HISTORY_PAGE_SIZE = 10;

type Theme = "dark" | "light";

// SVG(차트)는 CSS 변수 대신 직접 색을 넘긴다 (globals.css 토큰과 같은 값)
const CHART_COLORS: Record<
  Theme,
  {
    baseline: string;
    candidate: string;
    grid: string;
    tick: string;
    tooltipBg: string;
    tooltipBorder: string;
    tooltipLabel: string;
    barBase: string;
  }
> = {
  dark: {
    baseline: "#6b7280",
    candidate: "#2dd4bf",
    grid: "#2a2d33",
    tick: "#8b95a1",
    tooltipBg: "#1f2126",
    tooltipBorder: "rgba(255,255,255,0.1)",
    tooltipLabel: "#e5e8eb",
    barBase: "#4b5563",
  },
  light: {
    baseline: "#b0b8c1",
    candidate: "#14b8a6",
    grid: "#e5e8eb",
    tick: "#8b95a1",
    tooltipBg: "#ffffff",
    tooltipBorder: "#e5e8eb",
    tooltipLabel: "#333d4b",
    barBase: "#c4cad1",
  },
};

/* ---------- helpers ---------- */

function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISODate(d);
}

/** count 가중 평균으로 judge/version 등 세부 그룹을 합친다 */
function combine(rows: SummaryRow[]): MetricValues | null {
  if (rows.length === 0) return null;

  const avg = (field: keyof Omit<MetricValues, "count">) => {
    let sum = 0;
    let weight = 0;
    for (const r of rows) {
      const v = r[field];
      if (v == null) continue;
      sum += v * r.count;
      weight += r.count;
    }
    return weight ? sum / weight : null;
  };

  return {
    count: rows.reduce((s, r) => s + r.count, 0),
    accuracy: avg("accuracy"),
    faithfulness: avg("faithfulness"),
    latency: avg("latency"),
    total_tokens: avg("total_tokens"),
  };
}

const fmtPct = (v: number | null | undefined) =>
  v == null ? "-" : `${Math.round(v)}%`;

const fmtSec = (v: number | null | undefined) =>
  v == null ? "-" : `${v.toFixed(2)}s`;

const fmtInt = (v: number | null | undefined) =>
  v == null ? "-" : Math.round(v).toLocaleString();

const fmtPp = (v: number | null) =>
  v == null ? "-" : `${v >= 0 ? "+" : ""}${Math.round(v)} pp`;

function fmtMetric(metric: Metric, v: number | null) {
  if (metric === "latency") return fmtSec(v);
  if (metric === "total_tokens") return fmtInt(v);
  return fmtPct(v);
}

/* ---------- small UI pieces ---------- */

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
        active
          ? "bg-pill text-pill-fg hover:opacity-85"
          : "text-muted hover:bg-track hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-fg-3">
        {label}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-full border border-line-strong bg-transparent px-4 py-3 pr-10 text-sm text-fg outline-none cursor-pointer transition-colors hover:border-subtle focus:border-accent-line [&>option]:bg-panel"
        >
          {options.length === 0 && <option value="">데이터 없음</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        >
          <path
            d="M5 7.5l5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}

function InlineSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-sm text-muted">{label}</span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-40 appearance-none rounded-full border border-line-strong bg-transparent py-1.5 pl-3 pr-8 text-sm text-fg outline-none cursor-pointer transition-colors hover:border-subtle focus:border-accent-line [&>option]:bg-panel"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
        >
          <path
            d="M5 7.5l5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}

function StatCard({
  title,
  value,
  caption,
}: {
  title: string;
  value: string;
  caption: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-1.5 text-3xl font-bold tracking-tight text-accent">
        {value}
      </p>
      <p className="mt-1 text-sm text-muted">{caption}</p>
    </div>
  );
}

function RadioGroup({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 block text-sm font-semibold text-fg-3">
        {label}
      </legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={`group flex cursor-pointer items-center gap-2 py-3 pr-4 text-sm transition-colors ${
                checked ? "font-semibold text-fg" : "text-muted hover:text-fg"
              }`}
            >
              <input
                type="radio"
                name={label}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent-line/40 ${
                  checked ? "border-accent-line" : "border-line-strong group-hover:border-accent-line"
                }`}
              >
                {checked && (
                  <span className="h-2 w-2 rounded-full bg-accent-line" />
                )}
              </span>
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function LegendDots({
  items,
}: {
  items: { label: string; color: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-3 text-sm text-muted">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: i.color }}
          />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/* ---------- page ---------- */

export default function EvaluationPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [period, setPeriod] = useState<Period>("7d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const [model, setModel] = useState("");
  const [experimentId, setExperimentId] = useState(EXPERIMENTS[0].id);
  const [metric, setMetric] = useState<Metric>("accuracy");
  const [theme, setTheme] = useState<Theme>("dark");
  // 평가 실행 후 대시보드 데이터 다시 조회
  const [reloadKey, setReloadKey] = useState(0);
  const chartColors = CHART_COLORS[theme];
  const [perfModel, setPerfModel] = useState("");
  const [perfType, setPerfType] = useState("");

  const startDate =
    period === "7d" ? daysAgo(6) : period === "30d" ? daysAgo(29) : customStart;
  const endDate = period === "custom" ? customEnd : daysAgo(0);

  // Evaluation History 페이징 (기간이 바뀌면 1페이지로)
  const rangeKey = `${startDate}|${endDate}`;
  const [pageState, setPageState] = useState({ key: rangeKey, page: 0 });
  const page = pageState.key === rangeKey ? pageState.page : 0;
  const setPage = (p: number) => setPageState({ key: rangeKey, page: p });

  const [pageRows, setPageRows] = useState<HistoryRow[]>([]);
  const [pageLoading, setPageLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      setPageLoading(true);
      try {
        const params = new URLSearchParams();
        if (startDate) params.set("start_date", startDate);
        if (endDate) params.set("end_date", endDate);
        params.set("limit", String(HISTORY_PAGE_SIZE));
        params.set("offset", String(page * HISTORY_PAGE_SIZE));

        const res = await fetch(`${API_URL}/api/evaluations?${params}`);
        if (!res.ok) throw new Error("평가 이력 조회 실패");
        const data = await res.json();
        if (!cancelled) setPageRows(data.data || []);
      } catch {
        if (!cancelled) setPageRows([]);
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    }

    loadPage();
    return () => {
      cancelled = true;
    };
  }, [startDate, endDate, page, reloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();
        if (startDate) params.set("start_date", startDate);
        if (endDate) params.set("end_date", endDate);

        const [summaryRes, historyRes] = await Promise.all([
          fetch(`${API_URL}/api/evaluations/summary?${params}`),
          fetch(`${API_URL}/api/evaluations?${params}&limit=100`),
        ]);

        if (!summaryRes.ok || !historyRes.ok) {
          throw new Error("평가 데이터 조회 실패");
        }

        const summaryData: Summary = await summaryRes.json();
        const historyData = await historyRes.json();

        if (!cancelled) {
          setSummary(summaryData);
          setHistory(historyData.data || []);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "조회 오류");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [startDate, endDate, reloadKey]);

  /* ----- derived data ----- */

  const experiment =
    EXPERIMENTS.find((e) => e.id === experimentId) ?? EXPERIMENTS[0];
  const { baseline, candidate } = experiment;

  const modelRows = summary?.models ?? [];
  const dailyRows = summary?.daily ?? [];

  const models = Array.from(new Set(modelRows.map((r) => r.model_name)));

  const perfRows = modelRows
    .filter(
      (r) =>
        (!perfModel || r.model_name === perfModel) &&
        (!perfType || r.model_type === perfType)
    )
    .sort(
      (a, b) =>
        a.model_name.localeCompare(b.model_name) ||
        Object.keys(MODE_LABEL).indexOf(a.model_type) -
          Object.keys(MODE_LABEL).indexOf(b.model_type)
    );
  const activeModel = models.includes(model) ? model : models[0] ?? "";

  const statsFor = (name: string, mode: Mode) =>
    combine(
      modelRows.filter((r) => r.model_name === name && r.model_type === mode)
    );

  const baseStats = statsFor(activeModel, baseline);
  const candStats = statsFor(activeModel, candidate);

  const gain =
    baseStats?.accuracy != null && candStats?.accuracy != null
      ? candStats.accuracy - baseStats.accuracy
      : null;

  // Performance Trend: 날짜별 baseline / candidate
  const dates = Array.from(
    new Set(
      dailyRows
        .filter((r) => r.model_name === activeModel)
        .map((r) => r.date as string)
    )
  ).sort();

  const chartData = dates.map((date) => {
    const pick = (mode: Mode) =>
      combine(
        dailyRows.filter(
          (r) =>
            r.date === date &&
            r.model_name === activeModel &&
            r.model_type === mode
        )
      )?.[metric] ?? null;

    return {
      date: date.slice(5),
      baseline: pick(baseline),
      candidate: pick(candidate),
    };
  });

  const yDomain: [number, number | "auto"] =
    metric === "accuracy" || metric === "faithfulness" ? [0, 100] : [0, "auto"];

  // Model Comparison
  const comparison = models
    .map((name) => {
      const b = statsFor(name, baseline)?.accuracy ?? null;
      const c = statsFor(name, candidate)?.accuracy ?? null;
      return { name, b, c, diff: b != null && c != null ? c - b : null };
    })
    .filter((m) => m.b != null || m.c != null);

  // Recent Evaluations
  const recent = history
    .filter(
      (r) =>
        r.status === "success" &&
        r.model_name === activeModel &&
        (r.model_type === baseline || r.model_type === candidate)
    )
    .slice(0, 6);

  const totalHistory = summary?.total_evaluations ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalHistory / HISTORY_PAGE_SIZE));
  const pageStart = Math.max(0, Math.min(page - 2, totalPages - 5));
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => pageStart + i
  );

  const legend = [
    { label: MODE_LABEL[baseline], color: chartColors.baseline },
    { label: MODE_LABEL[candidate], color: chartColors.candidate },
  ];

  /* ----- render ----- */

  return (
    <main
      data-theme={theme}
      className="dash min-h-screen w-full bg-page p-6 text-fg transition-colors"
    >
      <div className="mx-auto max-w-[1600px] space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-accent">HR Flow Research Lab</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Evaluation Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            모델 성능 및 평가 이력 분석
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-line p-1">
          <Pill active={theme === "dark"} onClick={() => setTheme("dark")}>
            Dark
          </Pill>
          <Pill active={theme === "light"} onClick={() => setTheme("light")}>
            Light
          </Pill>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
      <div className="min-w-0 space-y-6">

      <div className="space-y-4 rounded-2xl border border-line bg-panel p-5">

        {/* Period */}
        <div className="flex flex-wrap items-center gap-1">
          <Pill active={period === "7d"} onClick={() => setPeriod("7d")}>
            최근 7일
          </Pill>
          <Pill active={period === "30d"} onClick={() => setPeriod("30d")}>
            최근 30일
          </Pill>
          <Pill
            active={period === "custom"}
            onClick={() => setPeriod("custom")}
          >
            기간 선택
          </Pill>

          {period === "custom" && (
            <div className="ml-2 flex items-center gap-2 text-sm">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="cursor-pointer rounded-full border border-line-strong bg-transparent px-3 py-1.5 transition-colors hover:border-subtle"
              />
              <span className="text-subtle">~</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="cursor-pointer rounded-full border border-line-strong bg-transparent px-3 py-1.5 transition-colors hover:border-subtle"
              />
            </div>
          )}

          {loading && (
            <span className="ml-auto text-xs text-subtle">조회 중…</span>
          )}
        </div>

        {error && (
          <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <Select
            label="Model"
            value={activeModel}
            onChange={setModel}
            options={models.map((m) => ({ value: m, label: m }))}
          />
          <div className="lg:col-span-2">
            <RadioGroup
              label="Experiment"
              value={experimentId}
              onChange={setExperimentId}
              options={EXPERIMENTS.map((e) => ({ value: e.id, label: e.label }))}
            />
          </div>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            title="Total Evaluations"
            value={fmtInt(summary?.total_evaluations)}
            caption={
              <>
                <span className="text-success">
                  성공 {fmtInt(summary?.successful_evaluations)}
                </span>
                {" · "}
                <span className="text-danger">
                  실패 {fmtInt(summary?.failed_evaluations)}
                </span>
              </>
            }
          />
          <StatCard
            title="Average Accuracy"
            value={fmtPct(candStats?.accuracy)}
            caption={`${activeModel || "-"} · ${MODE_LABEL[candidate]}`}
          />
          <StatCard
            title={experiment.gainTitle}
            value={fmtPp(gain)}
            caption={experiment.gainCaption}
          />
          <StatCard
            title="Avg. Latency"
            value={fmtSec(candStats?.latency)}
            caption="답변 생성 시간"
          />
          <StatCard
            title="Avg. Tokens"
            value={fmtInt(candStats?.total_tokens)}
            caption="요청당 토큰"
          />
        </div>

        {/* Performance Trend */}
        <section className="rounded-2xl border border-line p-4">
          <h2 className="text-lg font-bold tracking-tight">Performance Trend</h2>

          <div className="mt-3 flex flex-wrap gap-1">
            {METRIC_TABS.map((t) => (
              <Pill
                key={t.id}
                active={metric === t.id}
                onClick={() => setMetric(t.id)}
              >
                {t.label}
              </Pill>
            ))}
          </div>

          <div className="mt-3">
            <LegendDots items={legend} />
          </div>

          {chartData.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">
              평가 데이터가 없습니다.
            </p>
          ) : (
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke={chartColors.grid}
                    strokeDasharray="5 5"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: chartColors.tick, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={yDomain}
                    tick={{ fill: chartColors.tick, fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    tickCount={5}
                  />
                  <Tooltip
                    cursor={{ stroke: chartColors.grid }}
                    contentStyle={{
                      background: chartColors.tooltipBg,
                      border: `1px solid ${chartColors.tooltipBorder}`,
                      borderRadius: 10,
                      fontSize: 13,
                    }}
                    labelStyle={{ color: chartColors.tooltipLabel }}
                    formatter={(v, name) => [
                      fmtMetric(metric, typeof v === "number" ? v : null),
                      name === "baseline"
                        ? MODE_LABEL[baseline]
                        : MODE_LABEL[candidate],
                    ]}
                  />
                  <Line
                    dataKey="baseline"
                    type="linear"
                    stroke={chartColors.baseline}
                    strokeWidth={3}
                    dot={{ r: 5, fill: chartColors.baseline, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                    connectNulls
                  />
                  <Line
                    dataKey="candidate"
                    type="linear"
                    stroke={chartColors.candidate}
                    strokeWidth={3}
                    dot={{ r: 5, fill: chartColors.candidate, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <p className="text-sm text-muted">
          전체 {summary?.total_evaluations ?? 0}건 · 성공{" "}
          {summary?.successful_evaluations ?? 0}건 · 실패{" "}
          {summary?.failed_evaluations ?? 0}건
        </p>
      </div>

        {/* Model Comparison */}
        <section className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-lg font-bold tracking-tight">Model Comparison</h2>
          <div className="mt-2">
            <LegendDots
              items={[
                { label: MODE_LABEL[baseline], color: chartColors.barBase },
                { label: MODE_LABEL[candidate], color: chartColors.candidate },
              ]}
            />
          </div>

          {comparison.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              비교할 데이터가 없습니다.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {comparison.map((m) => {
                const selected = m.name === activeModel;
                return (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => setModel(m.name)}
                    className="-mx-2 block w-[calc(100%+1rem)] cursor-pointer rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-track"
                  >
                    <div className="flex items-baseline justify-between text-sm font-semibold">
                      <span
                        className={
                          selected ? "text-accent" : "text-fg-2"
                        }
                      >
                        {m.name}
                      </span>
                      {m.diff != null && (
                        <span
                          className={
                            m.diff >= 0 ? "text-accent" : "text-danger"
                          }
                        >
                          {m.diff >= 0 ? "+" : ""}
                          {Math.round(m.diff)}pp
                        </span>
                      )}
                    </div>

                    {[
                      { v: m.b, color: "bg-bar-base", text: "text-muted" },
                      { v: m.c, color: "bg-accent-line", text: "text-fg-2" },
                    ].map((bar, i) => (
                      <div key={i} className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                          <div
                            className={`h-full rounded-full ${bar.color}`}
                            style={{
                              width: `${Math.max(0, Math.min(100, bar.v ?? 0))}%`,
                            }}
                          />
                        </div>
                        <span className={`w-9 text-right text-xs ${bar.text}`}>
                          {fmtPct(bar.v)}
                        </span>
                      </div>
                    ))}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Evaluations */}
        <section className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-lg font-bold tracking-tight">Recent Evaluations</h2>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-3 font-normal">Model</th>
                  <th className="py-3 font-normal">Type</th>
                  <th className="py-3 font-normal">Accuracy</th>
                  <th className="py-3 font-normal">Latency</th>
                </tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted">
                      최근 평가 이력이 없습니다.
                    </td>
                  </tr>
                ) : (
                  recent.map((row) => {
                    const isCandidate = row.model_type === candidate;
                    return (
                      <tr key={row.id} className="border-b border-line">
                        <td className="py-3">
                          <div>{row.model_name}</div>
                        </td>
                        <td className="py-3">
                          <div className="text-xs text-muted">
                            {MODE_LABEL[row.model_type] ?? row.model_type}
                          </div>
                        </td>
                        <td
                          className={`py-3 align-top ${
                            isCandidate
                              ? "font-semibold text-accent"
                              : "text-fg-2"
                          }`}
                        >
                          {fmtPct(row.accuracy)}
                        </td>
                        <td className="py-3 align-top text-fg-2">
                          {fmtSec(row.latency)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Model Performance */}
        <section className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">Model Performance</h2>
            <div className="flex flex-wrap items-center gap-4">
              <InlineSelect
                label="Model"
                value={perfModel}
                onChange={setPerfModel}
                options={[
                  { value: "", label: "전체" },
                  ...models.map((m) => ({ value: m, label: m })),
                ]}
              />
              <InlineSelect
                label="Type"
                value={perfType}
                onChange={setPerfType}
                options={[
                  { value: "", label: "전체" },
                  ...Object.entries(MODE_LABEL).map(([value, label]) => ({
                    value,
                    label,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  {[
                    "Model",
                    "Type",
                    "Judge",
                    "Version",
                    "Count",
                    "Accuracy",
                    "Faithfulness",
                    "Latency",
                    "Tokens",
                  ].map((label) => (
                    <th
                      key={label}
                      className="whitespace-nowrap px-2 py-3 font-normal"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {perfRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-muted">
                      평가 데이터가 없습니다.
                    </td>
                  </tr>
                ) : (
                  perfRows.map((row, i) => (
                    <tr
                      key={i}
                      className="border-b border-line text-fg-2"
                    >
                      <td className="whitespace-nowrap px-2 py-3">
                        {row.model_name}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3">
                        {MODE_LABEL[row.model_type] ?? row.model_type}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3">
                        {row.judge_model ?? "-"}
                      </td>
                      <td className="px-2 py-3">
                        {row.evaluation_version ?? "-"}
                      </td>
                      <td className="px-2 py-3">{row.count}</td>
                      <td className="px-2 py-3">{fmtPct(row.accuracy)}</td>
                      <td className="px-2 py-3">{fmtPct(row.faithfulness)}</td>
                      <td className="px-2 py-3">{fmtSec(row.latency)}</td>
                      <td className="px-2 py-3">{fmtInt(row.total_tokens)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Evaluation History */}
        <section className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">Evaluation History</h2>
            {pageLoading && (
              <span className="text-xs text-subtle">조회 중…</span>
            )}
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  {["Date", "Model", "Type", "Question", "Accuracy", "Status"].map(
                    (label) => (
                      <th
                        key={label}
                        className="whitespace-nowrap px-2 py-3 font-normal"
                      >
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-muted">
                      평가 이력이 없습니다.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-line text-fg-2"
                    >
                      <td className="whitespace-nowrap px-2 py-3">
                        {new Date(row.created_at).toLocaleString("ko-KR", {
                          timeZone: "Asia/Seoul",
                        })}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3">
                        {row.model_name}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3">
                        {MODE_LABEL[row.model_type] ?? row.model_type}
                      </td>
                      <td className="min-w-64 px-2 py-3">{row.question}</td>
                      <td className="px-2 py-3">{fmtPct(row.accuracy)}</td>
                      <td className="px-2 py-3">
                        <span
                          className={
                            row.status === "success"
                              ? "text-accent"
                              : "text-danger"
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-muted">
              {totalHistory === 0
                ? "0건"
                : `${page * HISTORY_PAGE_SIZE + 1}–${Math.min(
                    (page + 1) * HISTORY_PAGE_SIZE,
                    totalHistory
                  )} / ${totalHistory}건`}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(page - 1)}
                disabled={page === 0}
                className="cursor-pointer rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-track hover:text-fg disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted"
              >
                ‹ 이전
              </button>
              {pageNumbers.map((p) => (
                <Pill key={p} active={p === page} onClick={() => setPage(p)}>
                  {p + 1}
                </Pill>
              ))}
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages - 1}
                className="cursor-pointer rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-track hover:text-fg disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted"
              >
                다음 ›
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Run Evaluation (기존 /evaluation) */}
      <aside className="xl:sticky xl:top-6">
        <ComparisonPlayground onComplete={() => setReloadKey((k) => k + 1)} />
      </aside>
      </div>
      </div>
    </main>
  );
}
