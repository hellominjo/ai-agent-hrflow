import { Check } from "lucide-react";

import {
  CASE_STATUS_LABELS,
  formatCaseDate,
  type CaseHistory,
} from "@/types/case";

interface Props {
  history: CaseHistory[];
}

export default function CaseTimeline({
  history,
}: Props) {
  if (!history.length) {
    return (
      <p className="text-xs text-slate-400">
        등록된 처리 이력이 없습니다.
      </p>
    );
  }

  return (
    <section className="mt-3">
      <h4 className="mb-3 text-xs font-semibold text-slate-600">
        처리 이력
      </h4>

      <div className="space-y-0">
        {history.map((item, index) => (
          <div
            key={item.id}
            className="relative flex gap-3 pb-4"
          >
            {index < history.length - 1 && (
              <div
                className="absolute bottom-0 left-[8px]
                           top-4 w-px bg-slate-200"
              />
            )}

            <div
              className="relative z-10 flex h-[18px]
                         w-[18px] shrink-0 items-center
                         justify-center rounded-full
                         bg-gray-400"
            >
              <Check
                size={11}
                className="text-white"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-medium text-slate-700">
                  {CASE_STATUS_LABELS[item.new_status]}
                </span>

                <span className="text-[10px] text-slate-400">
                  {formatCaseDate(item.created_at, true)}
                </span>
              </div>

              {item.comment && (
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-500">
                  {item.comment}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}