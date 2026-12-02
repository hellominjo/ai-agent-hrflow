import { Check, Circle } from "lucide-react";

import {
  CASE_STATUS_LABELS,
  type CaseStatus,
} from "@/types/case";

interface Props {
  workflow: CaseStatus[];
  status: CaseStatus;
  caseType?: string;
  lastReachedStatus?: CaseStatus;
}

export default function CaseWorkflow({
  workflow,
  status,
  caseType,
  lastReachedStatus,
}: Props) {
  if (!workflow.length) return null;

  const completed = status === "completed";

  const closed = [
    "rejected",
    "cancelled",
  ].includes(status);

  const currentIndex = workflow.indexOf(
    closed
      ? lastReachedStatus ?? "submitted"
      : status,
  );

  return (
    <div
      className="flex w-full items-start py-2"
      aria-label={`현재 상태: ${CASE_STATUS_LABELS[status]}`}
    >
      {workflow.map((step, index) => {
        const reached =
          completed || index <= currentIndex;

        const checked =
          completed ||
          index < currentIndex ||
          (index === 0 && reached);

        const current =
          !completed &&
          !closed &&
          index === currentIndex;

        const circleColor = completed
          ? "bg-gray-400"
          : closed && reached
            ? "bg-gray-400"
            : reached
              ? "bg-[#5949df]"
              : "bg-[#e8e5f3]";

        const labelColor = completed || closed
          ? "text-gray-500"
          : reached
            ? "text-[#5949df]"
            : "text-slate-400";

        const label =
          caseType === "certificate" &&
          step === "processing"
            ? "발급 처리"
            : CASE_STATUS_LABELS[step];

        return (
          <div
            key={`${step}-${index}`}
            className="relative flex min-w-0 flex-1
                       flex-col items-center"
          >
            {/* 연결선 */}
            {index > 0 && (
              <div
                className={`
                  absolute right-1/2 top-[9px]
                  h-[2px] w-full
                  ${
                    completed || (closed && reached)
                      ? "bg-gray-400"
                      : reached
                        ? "bg-[#8070df]"
                        : "bg-[#e8e5f3]"
                  }
                `}
              />
            )}

            {/* 단계 아이콘 */}
            <div
              className={`
                relative z-10 flex h-[20px] w-[20px]
                items-center justify-center
                rounded-full ${circleColor}
                ${
                  current
                    ? "ring-2 ring-[#ddd6fe]"
                    : ""
                }
              `}
            >
              {checked ? (
                <Check
                  size={12}
                  strokeWidth={2.5}
                  className="text-white"
                />
              ) : (
                <Circle
                  size={5}
                  fill="white"
                  className="text-white"
                />
              )}
            </div>

            {/* 단계 명칭 */}
            <span
              className={`
                mt-1.5 text-center text-[9px]
                leading-tight ${labelColor}
                ${current ? "font-semibold" : ""}
              `}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}