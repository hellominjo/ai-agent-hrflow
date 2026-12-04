"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import type { CaseType } from "@/types/case";

interface Props {
  types: CaseType[];
  onSubmit: (
    caseType: string,
    description: string,
  ) => Promise<void>;
}

export default function CaseForm({
  types,
  onSubmit,
}: Props) {
  const [selected, setSelected] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canSubmit =
    !!selected &&
    !!description.trim() &&
    !submitting;

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!canSubmit) return;

    try {
      setSubmitting(true);
      setError("");

      await onSubmit(
        selected,
        description.trim(),
      );

      setDescription("");
      setSelected("");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "요청 제출에 실패했습니다.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white px-3 py-3 border-b border-[#e5e1f4]"
    >
      {/* 요청 유형 */}
    <div className="flex w-full min-w-0 flex-nowrap
                    gap-1.5 overflow-x-auto
                    scrollbar-hide ml-1">
    {types.map((type) => {
        const active = selected === type.case_type;

        return (
        <button
            key={type.case_type}
            type="button"
            disabled={submitting}
            aria-pressed={active}
            onClick={() => setSelected(type.case_type)}
            className={`
            shrink-0 whitespace-nowrap
            rounded-full border px-3 py-2
            text-xs transition-colors
            ${
                active
                ? "border-[#5949df] bg-[#efebff] text-[#5949df]"
                : "border-[#e5e1f4] bg-white text-slate-600"
            }
            `}
        >
            {type.title}
        </button>
        );
    })}
    </div>

      {/* 요청 내용 */}
      <textarea
        value={description}
        onChange={(e) =>
          setDescription(e.target.value)
        }
        placeholder="요청 상세 내용을 입력하세요."
        aria-label="요청 상세 내용"
        rows={3}
        maxLength={4000}
        disabled={submitting}
        className="mt-3 w-full resize-none
                   rounded-xl border border-[#e5e1f4]
                   bg-white p-3 text-sm
                   text-slate-700 outline-none
                   placeholder:text-slate-400
                   focus:border-[#5949df] mx-1"
      />

      {error && (
        <p className="mt-2 text-xs text-red-500">
          {error}
        </p>
      )}

      {/* 요청 제출 */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-2 flex w-full items-center
                   justify-center gap-2 rounded-xl
                   bg-[#5949df] py-3 text-sm
                   font-semibold text-white
                   disabled:opacity-50 mx-1"
      >
        {submitting && (
          <Loader2
            size={15}
            className="animate-spin"
          />
        )}

        {submitting
          ? "요청 접수 중..."
          : "요청 제출"}
      </button>
    </form>
  );
}