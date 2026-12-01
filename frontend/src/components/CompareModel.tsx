"use client";

import { useEffect, useState } from "react";

type Result = {
  mode: string;
  name: string;
  answer?: string;
  accuracy?: number | null;
  faithfulness?: number | null;
  latency?: number;
  retrieval_latency?: number;
  total_tokens?: number;
  reason?: string;
  error?: string;
};

type MetricKey = "accuracy" | "faithfulness" | "latency" | "total_tokens";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const FIELD_CLASS =
  "w-full rounded-2xl border border-line-strong bg-transparent p-4 text-sm text-fg outline-none placeholder:text-subtle focus:border-accent-line";

const METRICS: {
  key: MetricKey;
  label: string;
  short: string;
  better: "high" | "low";
}[] = [
  { key: "accuracy", label: "Accuracy", short: "Acc.", better: "high" },
  { key: "faithfulness", label: "Faithfulness", short: "Faith.", better: "high" },
  { key: "latency", label: "Latency", short: "Latency", better: "low" },
  { key: "total_tokens", label: "Tokens", short: "Tokens", better: "low" },
];

function formatMetric(key: MetricKey, value: number | null | undefined) {
  if (value == null) return "N/A";
  if (key === "latency") return `${value.toFixed(2)}s`;
  if (key === "total_tokens") return Math.round(value).toLocaleString();
  return `${Math.round(value)}%`;
}

/** 지표별 최고값(정확도·충실도는 최대, 지연·토큰은 최소) */
function bestValues(results: Result[]) {
  const ok = results.filter((r) => !r.error);
  const best: Partial<Record<MetricKey, number>> = {};
  for (const m of METRICS) {
    const values = ok
      .map((r) => r[m.key])
      .filter((v): v is number => typeof v === "number");
    if (values.length > 1) {
      best[m.key] = m.better === "high" ? Math.max(...values) : Math.min(...values);
    }
  }
  return best;
}

/**
 * 질문을 입력해 Base / RAG / Fine-tuning 모델 답변을 비교 평가한다.
 * 평가 결과는 백엔드에서 DB에 저장되며, 완료 후 onComplete 가 호출된다.
 * (.dash 테마 토큰 안에서 사용)
 */
export default function ComparisonPlayground({
  onComplete,
}: {
  onComplete?: () => void;
}) {
  const [question, setQuestion] = useState(
    "직무 교육비 지원 기준은 무엇인가요?"
  );

  const [reference, setReference] = useState(
    "연간 최대 100만원, 부서장 사전 승인 필요"
  );

  const [mode, setMode] = useState("initial");
  const [results, setResults] = useState<Result[]>([]);
  const [asked, setAsked] = useState({ question: "", reference: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);

  async function runComparison() {
    setLoading(true);
    setError("");
    setResults([]);
    setDetailOpen(false);

    try {
      const response = await fetch(`${API_URL}/api/compare`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question,
          reference,
          modes:
            mode === "initial"
              ? ["base", "rag"]
              : ["base", "rag", "fine_tuning", "rag_fine_tuning"],
        }),
      });

      if (!response.ok) {
        throw new Error("평가 API 호출 실패");
      }

      const data = await response.json();
      setResults(data.results);
      setAsked({ question, reference });
      onComplete?.();
    } catch {
      setError("평가 실행에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }

  const best = bestValues(results);

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl border border-line bg-panel p-5">
        <h2 className="text-lg font-bold tracking-tight">Model Evaluation</h2>

        <span className="relative block">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="w-full appearance-none rounded-full border border-line-strong bg-transparent px-4 py-3 pr-10 text-sm text-fg outline-none cursor-pointer transition-colors hover:border-subtle focus:border-accent-line [&>option]:bg-panel"
          >
            <option value="initial">Base LLM / RAG 비교</option>
            <option value="all">전체 4개 모델 비교</option>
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

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={6}
          className={FIELD_CLASS}
          placeholder="HR 관련 질문을 입력하세요."
        />

        <label className="block text-sm font-semibold text-fg-3">
          Reference Answer
        </label>

        <textarea
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className={FIELD_CLASS}
          placeholder="모범 답변을 입력하세요."
        />

        <button
          onClick={runComparison}
          disabled={loading || !question.trim()}
          className="w-full cursor-pointer rounded-full bg-cta p-3 text-sm font-semibold text-cta-fg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "모델 응답 및 성능 평가 중..." : "모델 평가하기"}
        </button>

        {error && <p className="text-sm text-danger">{error}</p>}
      </section>

      {results.length > 0 && (
        <section className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold tracking-tight">평가 결과</h3>
            <button
              type="button"
              onClick={() => setDetailOpen(true)}
              className="cursor-pointer rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-semibold text-fg-2 transition-colors hover:bg-track hover:text-fg"
            >
              상세보기
            </button>
          </div>

          {/* 공통 지표 요약 표 */}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-2.5 pr-2 font-normal">Model</th>
                  {METRICS.map((m) => (
                    <th
                      key={m.key}
                      className="whitespace-nowrap px-1.5 py-2.5 text-right font-normal"
                    >
                      {m.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.mode} className="border-b border-line align-top">
                    <td className="py-2.5 pr-2">
                      <div className="font-semibold text-fg">{r.name}</div>
                      {!r.error && r.accuracy != null && (
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-track">
                          <div
                            className="h-full rounded-full bg-accent-line"
                            style={{
                              width: `${Math.max(0, Math.min(100, r.accuracy))}%`,
                            }}
                          />
                        </div>
                      )}
                    </td>
                    {r.error ? (
                      <td
                        colSpan={METRICS.length}
                        className="px-1.5 py-2.5 text-right text-danger"
                      >
                        실패
                      </td>
                    ) : (
                      METRICS.map((m) => {
                        const v = r[m.key];
                        const isBest = v != null && best[m.key] === v;
                        return (
                          <td
                            key={m.key}
                            className={`whitespace-nowrap px-1.5 py-2.5 text-right tabular-nums ${
                              isBest ? "font-bold text-accent" : "text-fg-2"
                            }`}
                          >
                            {formatMetric(m.key, v)}
                          </td>
                        );
                      })
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs text-muted">
            <span className="font-bold text-accent">굵은 값</span>은 지표별 최고
            결과예요. 답변 비교는 상세보기에서 확인하세요.
          </p>
        </section>
      )}

      {detailOpen && (
        <DetailModal
          question={asked.question}
          reference={asked.reference}
          results={results}
          best={best}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </div>
  );
}

/* ---------- 답변 비교 팝업 ---------- */

function DetailModal({
  question,
  reference,
  results,
  best,
  onClose,
}: {
  question: string;
  reference: string;
  results: Result[];
  best: Partial<Record<MetricKey, number>>;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const cols =
    results.length >= 4
      ? "lg:grid-cols-4 md:grid-cols-2"
      : results.length === 3
        ? "lg:grid-cols-3"
        : "md:grid-cols-2";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-detail-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-line bg-panel text-fg shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div className="min-w-0 space-y-2">
            <h2
              id="compare-detail-title"
              className="text-lg font-bold tracking-tight"
            >
              답변 비교
            </h2>
            <p className="text-sm text-fg-2">
              <span className="mr-2 font-semibold text-muted">질문</span>
              {question}
            </p>
            {reference && (
              <p className="text-sm text-fg-2">
                <span className="mr-2 font-semibold text-muted">모범 답변</span>
                {reference}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="shrink-0 cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-track hover:text-fg"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Body: 모델별 답변 나란히 */}
        <div className={`grid gap-4 overflow-y-auto p-5 ${cols}`}>
          {results.map((r) => (
            <article
              key={r.mode}
              className="flex min-w-0 flex-col rounded-2xl border border-line bg-card p-4"
            >
              <h3 className="font-bold tracking-tight">{r.name}</h3>

              {r.error ? (
                <p className="mt-3 text-sm text-danger">{r.error}</p>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {METRICS.map((m) => {
                      const v = r[m.key];
                      const isBest = v != null && best[m.key] === v;
                      return (
                        <div
                          key={m.key}
                          className="rounded-xl border border-line px-3 py-2"
                        >
                          <p className="text-xs text-muted">{m.label}</p>
                          <p
                            className={`mt-0.5 font-bold tabular-nums ${
                              isBest ? "text-accent" : "text-fg"
                            }`}
                          >
                            {formatMetric(m.key, v)}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-4 text-xs font-semibold text-muted">답변</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-fg-2">
                    {r.answer}
                  </p>

                  {r.reason && (
                    <>
                      <p className="mt-4 text-xs font-semibold text-muted">
                        평가 근거
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {r.reason}
                      </p>
                    </>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
