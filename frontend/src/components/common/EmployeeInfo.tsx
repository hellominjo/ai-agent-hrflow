"use client";

import { useEffect, useState } from "react";
import {
  User,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

import {
  getCurrentEmployee,
  type Employee,
} from "@/lib/payroll";

export default function EmployeeInfo() {
  const [employee, setEmployee] =
    useState<Employee | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEmployee() {
      try {
        const data = await getCurrentEmployee();

        if (active) {
          setEmployee(data);
          setError("");
        }
      } catch {
        if (active) {
          setError("연결 실패");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadEmployee();

    return () => {
      active = false;
    };
  }, []);

  return (
  <div className="flex shrink-0 items-center gap-3
                  border-b border-[#e5e1f4]
                  bg-white px-3 py-3">

    {/* 프로필 아이콘 */}
    <div className="flex h-10 w-10 shrink-0
                    items-center justify-center
                    rounded-full bg-[#ede9fe]
                    text-[#5949df]">
      <User size={21} strokeWidth={1.8} />
    </div>

    {/* 직원 정보 */}
    <div className="min-w-0 flex-1">
      <p className="text-sm font-bold text-slate-900">
        {employee
          ? `${employee.name} ${employee.position}`
          : "직원 정보"}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {employee
          ? `${employee.department} · ${employee.employee_id}`
          : loading
            ? "직원 정보를 불러오고 있습니다."
            : "직원 정보를 확인할 수 없습니다."}
      </p>
    </div>

    {/* 연결 상태 */}
    <div className="shrink-0">
      {loading ? (
        <span className="flex items-center gap-1
                         text-[11px] text-slate-400">
          <Loader2 size={13} className="animate-spin" />
          연결 중
        </span>
      ) : error ? (
        <span className="flex items-center gap-1
                         text-[11px] text-red-500">
          <AlertCircle size={13} />
          {error}
        </span>
      ) : employee ? (
        <span className="flex items-center gap-1
                         text-[11px] text-green-600">
          <CheckCircle2 size={13} />
          연결 완료
        </span>
      ) : null}
    </div>

  </div>
 );
}