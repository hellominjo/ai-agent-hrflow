"use client";

import type {
  HRCase,
  CaseFilter,
} from "@/types/case";

interface Props {
  cases: HRCase[];
  filter: CaseFilter;
  onChange: (filter: CaseFilter) => void;
}

export default function CaseSummary({
  cases,
  filter,
  onChange,
}: Props) {
  const submitted = cases.filter(
    (item) => item.status === "submitted",
  ).length;

  const active = cases.filter((item) =>
    [
      "reviewing",
      "approved",
      "processing",
    ].includes(item.status),
  ).length;

  const completed = cases.filter(
    (item) => item.status === "completed",
  ).length;

  const closed = cases.filter((item) =>
    ["rejected", "cancelled"].includes(item.status),
  ).length;

  const items: {
    key: CaseFilter;
    label: string;
    count: number;
  }[] = [
    {
      key: "all",
      label: "전체",
      count: cases.length,
    },
    {
      key: "submitted",
      label: "접수",
      count: submitted,
    },
    {
      key: "active",
      label: "처리 중",
      count: active,
    },
    {
      key: "completed",
      label: "완료",
      count: completed,
    },
  ];

  if (closed > 0) {
    items.push({
      key: "closed",
      label: "종료",
      count: closed,
    });
  }

  return (
    <section className="space-y-2 px-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700 ml-1">
          나의 요청 현황
        </h2>

        <span className="text-[11px] text-slate-400">
          조회 {cases.length}건
        </span>
      </div>

      <div
        className="flex items-center gap-1
                   rounded-lg bg-[#eeebf8] p-1"
      >
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => onChange(item.key)}
            className={`
              flex-1 whitespace-nowrap rounded-md
              px-1 py-2 text-[11px]
              ${
                filter === item.key
                  ? "bg-white font-semibold text-[#5949df] shadow-sm"
                  : "text-slate-500"
              }
            `}
          >
            {item.label}{" "}
            <span className="font-semibold">
              {item.count}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}