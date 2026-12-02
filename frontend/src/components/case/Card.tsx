"use client";

import { useState } from "react";

import {
  ChevronDown,
  ChevronUp,
  Clock,
  CheckCircle2,
  Loader2,
  Info,
} from "lucide-react";

import {
  CASE_STATUS_LABELS,
  CASE_STATUS_MESSAGES,
  formatCaseDate,
  type HRCase,
  type CaseType,
} from "@/types/case";

import { getCase } from "@/lib/cases";

import CaseWorkflow from "./Workflow";
import CaseTimeline from "./Timeline";

interface Props {
  item: HRCase;
  config?: CaseType;
}

export default function CaseCard({
  item,
  config,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<HRCase | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const completed = item.status === "completed";

  const closed = [
    "completed",
    "rejected",
    "cancelled",
  ].includes(item.status);

  const statusLabel =
    item.status === "reviewing"
      ? "검토 중"
      : item.status === "processing"
        ? "처리 중"
        : CASE_STATUS_LABELS[item.status];

  const statusMessage =
    config?.status_messages?.[item.status] ??
    CASE_STATUS_MESSAGES[item.status];

  const lastReachedStatus = detail?.history
    ?.filter((entry) =>
      item.workflow.includes(entry.new_status),
    )
    .at(-1)?.new_status;

  async function handleExpand() {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    setLoading(true);
    setError("");

    try {
      const result = await getCase(item.id);
      setDetail(result);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "상세 조회에 실패했습니다.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <article
      className={`
        rounded-2xl border p-3
        ${
          closed
            ? "border-gray-200 bg-[#f1f2f4]"
            : "border-[#e5e1f4] bg-white"
        }
      `}
    >
      <button
        type="button"
        onClick={handleExpand}
        aria-expanded={expanded}
        className="block w-full text-left"
      >
        {/* 요청 번호 및 신청일 */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-500">
            {item.case_number}
          </span>

          <span className="text-[10px] text-slate-400">
            신청일 {formatCaseDate(item.created_at)}
          </span>
        </div>

        {/* 요청 제목 및 상태 */}
        <div className="mt-1.5 flex items-center gap-2">
          <h3
            className={`
              min-w-0 flex-1 break-words
              text-sm font-bold
              ${
                closed
                  ? "text-gray-600"
                  : "text-slate-800"
              }
            `}
          >
            {item.title}
          </h3>

          <span
            className={`
              shrink-0 text-[11px] font-medium
              ${
                closed
                  ? "text-gray-500"
                  : "text-[#5949df]"
              }
            `}
          >
            {statusLabel}
          </span>

          {expanded ? (
            <ChevronUp
              size={13}
              className="text-slate-400"
            />
          ) : (
            <ChevronDown
              size={13}
              className="text-slate-400"
            />
          )}
        </div>
      </button>

      {/* Mini Workflow */}
      <div className="mt-3">
        <CaseWorkflow
          workflow={item.workflow}
          status={item.status}
          caseType={item.case_type}
          lastReachedStatus={lastReachedStatus}
        />
      </div>

      {/* 처리 안내 메시지 */}
      {statusMessage && (
        <div
          className={`
            mt-1 flex items-center justify-center
            gap-1.5 rounded-lg border px-2 py-2
            text-center text-[11px] leading-relaxed
            ${
              closed
                ? "border-gray-200 bg-[#e7e9ed] text-gray-500"
                : "border-[#ddd6fe] bg-[#f4f1ff] text-[#5949df]"
            }
          `}
        >
          {completed ? (
            <CheckCircle2
              size={13}
              className="shrink-0"
            />
          ) : closed ? (
            <Info
              size={13}
              className="shrink-0"
            />
          ) : (
            <Clock
              size={13}
              className="shrink-0"
            />
          )}

          {statusMessage}
        </div>
      )}

      {/* 상세 내용 */}
      {expanded && (
        <div className="mt-3 border-t border-gray-200 pt-3">
          {loading ? (
            <div className="flex justify-center py-3">
              <Loader2
                size={18}
                className="animate-spin text-[#5949df]"
              />
            </div>
          ) : error ? (
            <p className="text-xs text-red-500">
              {error}
            </p>
          ) : detail ? (
            <div className="space-y-3">
              <section>
                <h4 className="text-xs font-semibold text-slate-600">
                  요청 내용
                </h4>

                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600">
                  {detail.description}
                </p>
              </section>

              {detail.resolution && (
                <section className="rounded-xl border border-gray-200 bg-white p-3">
                  <h4 className="text-xs font-semibold text-slate-700">
                    담당자 답변
                  </h4>

                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600">
                    {detail.resolution}
                  </p>
                </section>
              )}

              {detail.completed_at && (
                <p className="text-[10px] text-slate-400">
                  종료일{" "}
                  {formatCaseDate(
                    detail.completed_at,
                    true,
                  )}
                </p>
              )}

              <CaseTimeline
                history={detail.history || []}
              />
            </div>
          ) : null}
        </div>
      )}
    </article>
  );
}