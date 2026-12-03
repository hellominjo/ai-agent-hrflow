"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  Wallet,
  Send,
  Loader2,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import AgentLayout from "@/components/common/AgentLayout";

import {
  EMPLOYEE_ID,
  getCurrentEmployee,
  chatPayroll,
  type Employee,
  type PayrollChatResponse,
} from "@/lib/payroll";

import { normalizeMarkdown } from "@/lib/markdown";

// ==================================================
// Types
// ==================================================

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  response?: PayrollChatResponse;
}

// ==================================================
// 추천 질문
// ==================================================

const QUICK_QUESTIONS = [
  "이번 달 급여명세서 보여줘",
  "지난달과 비교해줘",
  "급여가 왜 줄었어?",
  "공제 항목 알려줘",
  "실수령액은 얼마야?",
];

// ==================================================
// Payroll Page
// ==================================================

export default function PayrollPage() {
  const router = useRouter();

  // 직원 정보
  const [employee, setEmployee] =
    useState<Employee | null>(null);

  const [employeeLoading, setEmployeeLoading] =
    useState(true);

  const [employeeError, setEmployeeError] =
    useState("");

  // 채팅 정보
  const [messages, setMessages] =
    useState<Message[]>([]);

  const [question, setQuestion] =
    useState("");

  const [suggestions, setSuggestions] =
    useState(QUICK_QUESTIONS);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  const pendingRef = useRef(false);

  // ==================================================
  // 직원 정보 조회
  // ==================================================

  useEffect(() => {
    let active = true;

    async function loadEmployee() {
      try {
        if (!EMPLOYEE_ID) {
          throw new Error(
            "Employee ID가 설정되지 않았습니다."
          );
        }

        const data = await getCurrentEmployee();

        if (active) {
          setEmployee(data);
          setEmployeeError("");
        }

      } catch (err) {
        if (active) {
          setEmployeeError(
            err instanceof Error
              ? err.message
              : "직원 정보 조회에 실패했습니다."
          );
        }

      } finally {
        if (active) {
          setEmployeeLoading(false);
        }
      }
    }

    void loadEmployee();

    return () => {
      active = false;
    };
  }, []);

  // ==================================================
  // 채팅 자동 스크롤
  // ==================================================

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, loading, error, employeeError]);

  // ==================================================
  // 질문 전송
  // ==================================================

  async function handleSend(value: string) {
    const text = value.trim();

    if (
      !text ||
      pendingRef.current ||
      !employee ||
      employeeLoading
    ) {
      return;
    }

    pendingRef.current = true;

    const history = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    const messageId = crypto.randomUUID();

    setMessages((prev) => [
      ...prev,
      {
        id: messageId,
        role: "user",
        content: text,
      },
    ]);

    setQuestion("");
    setError("");
    setLoading(true);

    try {
      const response = await chatPayroll(
        text,
        history
      );

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.answer,
          response,
        },
      ]);

      if (response.suggestions?.length) {
        setSuggestions(response.suggestions);
      }

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "급여 정보를 조회하지 못했습니다."
      );

      setMessages((prev) =>
        prev.filter(
          (message) => message.id !== messageId
        )
      );

      setQuestion(text);

    } finally {
      pendingRef.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    void handleSend(question);
  }
  function handleRefresh() {
    window.location.reload();
  }

  // ==================================================
  // UI
  // ==================================================

  return (
    <AgentLayout
      title="급여명세서 설명"
      subtitle="Payroll Agent · 급여 정보 자동 계산"
      onRefresh={handleRefresh}
    >
      <div className="payroll-chat-page flex h-full w-full min-h-0 min-w-0 max-w-full flex-1 flex-col items-stretch self-stretch overflow-hidden">

        {/* ============================================= */}
        {/* 1. 채팅 영역 */}
        {/* ============================================= */}

        <div
          ref={scrollRef}
          className="relative flex w-full min-w-0 max-w-full min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden bg-[#f6f6fa]"
        >

          {/* 초기 안내 화면 */}
          {messages.length === 0 && (

            <div className="payroll-empty-state flex min-w-0 w-full flex-1 flex-col items-center justify-center px-4 py-6">

              <Wallet
                size={30}
                strokeWidth={1.8}
                className="mb-4 text-[#5949df]"
              />

              <h2 className="text-center text-[16px] font-bold text-slate-900">
                어떤 급여 정보가 궁금하신가요?
              </h2>

              <p className="mt-3 text-center text-xs leading-6 text-slate-500">
                급여명세서, 실수령액, 급여 변동 등
                <br />
                궁금한 급여 정보를 질문해주세요.
              </p>

            </div>

          )}

          {/* 채팅 메시지 */}
          {messages.length > 0 && (

            <div className="w-full min-w-0 space-y-5 px-4 py-5">

              {messages.map((message) => (

                <div
                  key={message.id}
                  className={`flex w-full min-w-0 items-start gap-2 ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >

                  {/* AI 아이콘 */}
                  {message.role === "assistant" && (

                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#7565e8] text-[11px] font-bold text-white">
                      AI
                    </div>

                  )}

                  {/* 메시지 Bubble */}
                  <div
                    className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-6 ${
                      message.role === "user"
                        ? "rounded-tr-sm bg-[#5949df] text-white"
                        : "rounded-tl-sm bg-[#efedf8] text-slate-800"
                    }`}
                  >

                    {message.role === "user" ? (

                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>

                    ) : (

                      <>

                        {/* AI 답변 */}
                        <div className="payroll-markdown min-w-0 max-w-full break-words">

                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                          >
                            {normalizeMarkdown(
                              message.content
                            )}
                          </ReactMarkdown>

                        </div>

                        {/* 급여명세서 카드 */}
                        {message.response?.intent ===
                          "payroll_detail" &&
                          message.response.data && (

                            <PayrollStatement
                              data={message.response.data}
                            />

                          )}

                        {/* 급여 비교 카드 */}
                        {[
                          "payroll_compare",
                          "payroll_explain",
                        ].includes(
                          message.response?.intent || ""
                        ) &&
                          message.response?.data && (

                            <PayrollComparison
                              data={message.response.data}
                            />

                          )}

                        {/* 급여 확인 요청 */}
                        {message.response?.next_action?.url ===
                          "/cases" && (

                            <button
                              type="button"
                              onClick={() =>
                                router.push("/cases")
                              }
                              className="mt-3 w-full rounded-lg border border-[#5949df]/20 bg-white py-2.5 text-xs font-semibold text-[#5949df]"
                            >
                              급여 확인 요청하기
                            </button>

                          )}

                      </>

                    )}

                  </div>

                  {/* 사용자 아이콘 */}
                  {message.role === "user" && (

                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-[11px] font-bold text-white">
                      나
                    </div>

                  )}

                </div>

              ))}

              {/* 답변 생성 중 */}
              {loading && (

                <div
                  className="flex min-w-0 items-start gap-2"
                  role="status"
                >

                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#7565e8] text-[11px] font-bold text-white">
                    AI
                  </div>

                  <div className="flex min-w-0 items-center gap-2 rounded-xl bg-[#efedf8] px-4 py-3 text-xs text-slate-500">

                    <Loader2
                      size={15}
                      className="shrink-0 animate-spin text-[#5949df]"
                    />

                    급여 정보를 확인하고 있습니다.

                  </div>

                </div>

              )}

            </div>

          )}

          {/* 오류 메시지 */}
          {(error || employeeError) && (

            <div
              role="alert"
              className="mx-4 mb-4 min-w-0 break-words rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600"
            >
              {error || employeeError}
            </div>

          )}

        </div>

        {/* ============================================= */}
        {/* 2. 추천 질문 및 입력창 */}
        {/* ============================================= */}

        <section className="w-full min-w-0 max-w-full shrink-0 overflow-hidden border-t border-[#e4e1f1] bg-white">

          {/* 추천 질문 */}
          <div className="payroll-quick-questions scrollbar-hide flex w-full min-w-0 max-w-full flex-nowrap gap-2 overflow-x-auto px-2 py-3">

            {suggestions.map((item) => (

              <button
                key={item}
                type="button"
                disabled={
                  loading ||
                  !employee ||
                  employeeLoading
                }
                onClick={() => handleSend(item)}
                className="shrink-0 whitespace-nowrap rounded-full bg-[#eeebff] px-3 py-2.5 text-[11px] font-semibold text-[#5949df] disabled:opacity-50"
              >
                {item}
              </button>

            ))}

          </div>

          {/* 질문 입력창 */}
          <form
            onSubmit={handleSubmit}
            className="flex w-full min-w-0 items-center gap-2 px-2 pb-3 pt-1"
          >

            <input
              value={question}
              onChange={(e) =>
                setQuestion(e.target.value)
              }
              placeholder="궁금한 급여 정보를 질문하세요."
              aria-label="급여 질문"
              maxLength={2000}
              disabled={
                !employee ||
                employeeLoading
              }
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#ded9f4] bg-white px-3 text-xs outline-none placeholder:text-slate-400 focus:border-[#5949df] disabled:bg-slate-50"
            />

            {/* 전송 버튼 */}
            <button
              type="submit"
              disabled={
                !question.trim() ||
                loading ||
                !employee ||
                employeeLoading
              }
              aria-label="질문 전송"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5949df] text-white disabled:bg-[#afa5ef]"
            >

              {loading ? (

                <Loader2
                  size={18}
                  className="animate-spin"
                />

              ) : (

                <Send size={18} />

              )}

            </button>

          </form>

        </section>

      </div>

    </AgentLayout>
  );
}

// ==================================================
// 금액 표시 Utility
// ==================================================

function money(value: unknown) {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? `${value.toLocaleString("ko-KR")}원`
    : "확인 불가";
}

// ==================================================
// 급여명세서 카드
// ==================================================

function PayrollStatement({
  data,
}: {
  data: Record<string, unknown>;
}) {
  const items =
    (data.items as Record<string, number>) || {};

  const payments = Object.entries(items).filter(
    ([, amount]) => amount > 0
  );

  const deductions = Object.entries(items).filter(
    ([, amount]) => amount < 0
  );

  return (
    <div className="mt-3 w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-[#e4e1f1] bg-white">

      {/* 실수령액 */}
      <div className="bg-[#eeebff] p-4">

        <p className="text-[11px] font-semibold text-[#5949df]">
          {String(data.month ?? "")} 급여명세서
        </p>

        <p className="mt-2 text-[10px] text-slate-500">
          실수령액
        </p>

        <p className="mt-1 break-words text-xl font-extrabold text-[#5949df]">
          {money(data.net_pay)}
        </p>

      </div>

      <div className="min-w-0 p-3">

        {/* 지급 항목 */}
        <p className="mb-2 text-[11px] font-bold text-slate-500">
          지급 항목
        </p>

        {payments.map(([name, amount]) => (

          <div
            key={name}
            className="flex min-w-0 justify-between gap-2 border-b border-slate-100 py-2 text-[11px]"
          >

            <span className="min-w-0 break-words">
              {name}
            </span>

            <span className="shrink-0 font-semibold">
              {money(amount)}
            </span>

          </div>

        ))}

        {/* 공제 항목 */}
        <p className="mb-2 mt-4 text-[11px] font-bold text-slate-500">
          공제 항목
        </p>

        {deductions.map(([name, amount]) => (

          <div
            key={name}
            className="flex min-w-0 justify-between gap-2 border-b border-slate-100 py-2 text-[11px]"
          >

            <span className="min-w-0 break-words">
              {name}
            </span>

            <span className="shrink-0 text-orange-600">
              {money(amount)}
            </span>

          </div>

        ))}

        {/* 급여 합계 */}
        <div className="mt-3 min-w-0 space-y-2 rounded-lg bg-slate-50 p-3">

          <div className="flex justify-between gap-2">

            <span>지급액 합계</span>

            <strong>
              {money(data.total_payment)}
            </strong>

          </div>

          <div className="flex justify-between gap-2">

            <span>공제액 합계</span>

            <strong>
              {money(data.total_deduction)}
            </strong>

          </div>

          <div className="flex justify-between gap-2 border-t border-slate-200 pt-2 font-extrabold text-[#5949df]">

            <span>실수령액</span>

            <span>
              {money(data.net_pay)}
            </span>

          </div>

        </div>

        <p className="mt-3 text-[10px] text-slate-400">
          백엔드 급여명세서 조회 결과
        </p>

      </div>

    </div>
  );
}

// ==================================================
// 급여 비교 카드
// ==================================================

function PayrollComparison({
  data,
}: {
  data: Record<string, unknown>;
}) {
  const items = Array.isArray(data.items)
    ? (data.items as {
        name: string;
        previous: number;
        current: number;
        difference: number;
      }[])
    : [];

  const difference =
    typeof data.difference === "number"
      ? data.difference
      : null;

  const changedItems = items.filter(
    (item) =>
      typeof item.difference === "number" &&
      item.difference !== 0
  );

  return (
    <div className="mt-3 w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-[#e4e1f1] bg-white p-3">

      {/* 비교 대상 월 */}
      <p className="text-[11px] font-semibold text-slate-500">

        {String(data.previous_month ?? "")}

        {" → "}

        {String(data.current_month ?? "")}

      </p>

      {/* 실수령액 변동 */}
      <div className="my-3 rounded-lg bg-[#eeebff] p-3">

        <p className="text-[10px] text-slate-500">
          실수령액 변동
        </p>

        <p
          className={`mt-1 break-words text-xl font-extrabold ${
            difference !== null && difference < 0
              ? "text-orange-600"
              : "text-[#5949df]"
          }`}
        >

          {difference !== null && difference > 0
            ? "+"
            : ""}

          {money(difference)}

        </p>

      </div>

      {/* 월별 실수령액 */}
      <div className="mb-3 grid min-w-0 grid-cols-2 gap-2">

        <div className="min-w-0 rounded-lg bg-slate-50 p-2">

          <p className="text-[10px] text-slate-500">
            {String(data.previous_month ?? "")}
          </p>

          <strong className="break-words">
            {money(data.previous_total)}
          </strong>

        </div>

        <div className="min-w-0 rounded-lg bg-slate-50 p-2">

          <p className="text-[10px] text-slate-500">
            {String(data.current_month ?? "")}
          </p>

          <strong className="break-words">
            {money(data.current_total)}
          </strong>

        </div>

      </div>

      {/* 주요 변동 항목 */}
      <p className="mb-2 text-[11px] font-bold text-slate-500">
        주요 변동 항목
      </p>

      {Array.isArray(data.items) &&
        changedItems.length === 0 && (

          <p className="text-xs text-slate-500">
            변동된 급여 항목이 없습니다.
          </p>

        )}

      {!Array.isArray(data.items) && (

        <p className="text-xs text-slate-500">
          상세 변동 항목을 확인할 수 없습니다.
        </p>

      )}

      {changedItems.map((item) => (

        <div
          key={item.name}
          className="flex min-w-0 justify-between gap-2 border-b border-slate-100 py-2 text-[11px]"
        >

          <span className="min-w-0 break-words">
            {item.name}
          </span>

          <span
            className={`shrink-0 font-semibold ${
              item.difference < 0
                ? "text-orange-600"
                : "text-blue-600"
            }`}
          >

            {item.difference > 0 ? "+" : ""}

            {money(item.difference)}

          </span>

        </div>

      ))}

      {/* 변동 합계 */}
      <div className="mt-2 flex justify-between gap-2 pt-2 font-extrabold">

        <span>변동 합계</span>

        <span
          className={
            difference !== null && difference < 0
              ? "text-orange-600"
              : "text-[#5949df]"
          }
        >

          {difference !== null && difference > 0
            ? "+"
            : ""}

          {money(difference)}

        </span>

      </div>

    </div>
  );
}