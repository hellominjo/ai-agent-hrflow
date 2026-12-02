"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ClipboardList,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import AgentLayout from "@/components/common/AgentLayout";

import CaseForm from "@/components/case/Form";
import CaseSummary from "@/components/case/Summary";
import CaseCard from "@/components/case/Card";

import {
  getCaseTypes,
  getCases,
  createCase,
} from "@/lib/cases";

import type {
  HRCase,
  CaseType,
  CaseFilter,
} from "@/types/case";


export default function CasesPage() {
  const [types, setTypes] = useState<CaseType[]>([]);
  const [cases, setCases] = useState<HRCase[]>([]);

  const [filter, setFilter] =
    useState<CaseFilter>("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");


  // 초기 데이터 조회 및 새로고침
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [typeData, caseData] =
        await Promise.all([
          getCaseTypes(),
          getCases(),
        ]);

      setTypes(typeData);
      setCases(caseData);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Case 정보를 불러오지 못했습니다.",
      );
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    void loadData();
  }, [loadData]);


  // 안내 메시지 자동 숨김
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setMessage("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [message]);


  // 신규 Case 등록
  async function handleCreate(
    caseType: string,
    description: string,
  ) {
    const result = await createCase({
      case_type: caseType,
      description,
      agent_type: "manual",
      prompt_log_id: null,
    });

    setCases((previous) => [
      result,
      ...previous.filter(
        (item) => item.id !== result.id,
      ),
    ]);

    setFilter("all");

    setMessage(
      `${result.case_number} 요청이 접수되었습니다.`,
    );
  }


  // 상태별 필터링
  const filteredCases = cases.filter((item) => {
    switch (filter) {
      case "submitted":
        return item.status === "submitted";

      case "active":
        return [
          "reviewing",
          "approved",
          "processing",
        ].includes(item.status);

      case "completed":
        return item.status === "completed";

      case "closed":
        return [
          "rejected",
          "cancelled",
        ].includes(item.status);

      default:
        return true;
    }
  });


  return (
    <AgentLayout
      title="내 Case"
      subtitle="Case Agent · 업무 요청 및 처리 현황"
      onRefresh={loadData}
    >
      <div
        className="flex w-full min-w-0 flex-nowrap
                   gap-1.5 overflow-x-auto scrollbar-hide py-3"
      >
        <div className="space-y-3">

          {/* 성공 안내 */}
          {message && (
            <div
              role="status"
              className="flex items-center gap-2
                         rounded-xl border border-green-100
                         bg-green-50 p-3
                         text-xs text-green-700"
            >
              <CheckCircle2 size={15} />
              {message}
            </div>
          )}

          {/* 오류 안내 */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-100
                         bg-red-50 p-3"
            >
              <div className="flex items-center gap-2 text-xs text-red-600">
                <AlertCircle size={15} />
                {error}
              </div>

              <button
                type="button"
                onClick={loadData}
                className="mt-2 text-xs font-medium text-red-600"
              >
                다시 시도
              </button>
            </div>
          )}

          {/* 로딩 */}
          {loading ? (
            <div
              className="flex flex-col items-center
                         justify-center gap-2 py-12"
            >
              <Loader2
                size={22}
                className="animate-spin text-[#5949df]"
              />

              <p className="text-xs text-slate-400">
                요청 정보를 불러오고 있습니다.
              </p>
            </div>
          ) : (
            <>
              {/* 요청 등록 */}
              {types.length > 0 && (
                <CaseForm
                  types={types}
                  onSubmit={handleCreate}
                />
              )}

              {/* 나의 요청 현황 */}
              <CaseSummary
                cases={cases}
                filter={filter}
                onChange={setFilter}
              />

              {/* 요청 목록 */}
              <div className="space-y-2">
                {filteredCases.length > 0 ? (
                  filteredCases.map((item) => (
                    <CaseCard
                      key={`${item.id}-${item.updated_at}`}
                      item={item}
                      config={types.find(
                        (type) =>
                          type.case_type === item.case_type,
                      )}
                    />
                  ))
                ) : (
                  <div
                    className="flex flex-col items-center
                               justify-center rounded-2xl
                               border border-dashed
                               border-[#e5e1f4] bg-white
                               py-10"
                  >
                    <ClipboardList
                      size={28}
                      className="text-[#c4baf0]"
                    />

                    <p className="mt-2 text-xs text-slate-400">
                      {error
                        ? "요청 목록을 확인할 수 없습니다."
                        : "등록된 요청이 없습니다."}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </AgentLayout>
  );
}