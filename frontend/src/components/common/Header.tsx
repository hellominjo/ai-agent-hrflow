"use client";

import { useState } from "react";
import { Diamond, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const API_URL = (
  process.env.AGENT_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

const EMPLOYEE_ID = process.env.EMPLOYEE_ID || "";

interface Props {
  showPolicyHero?: boolean;
}

export default function Header({ showPolicyHero = true }: Props) {
  const [showSettings, setShowSettings] = useState(false);
  const pathname = usePathname();

  return (
    <>
      {/* Header */}
      <header className="flex h-[62px] items-center justify-between bg-gradient-to-r from-[#40358e] to-[#5949df] px-5 text-white">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl text-white no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          aria-label="HR Flow 홈으로 이동"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
            <Diamond size={17} fill="white" />
          </div>

          <span className="text-sm font-extrabold">
            HR FLOW AGENT
          </span>
        </Link>

        <button
          onClick={() => setShowSettings(true)}
          className="rounded-xl bg-white/15 p-2.5"
          aria-label="연결 설정"
        >
          <Settings size={18} />
        </button>
      </header>

      {pathname === "/home" && (
        <section
          aria-hidden={!showPolicyHero}
          className={`hr-policy-hero${showPolicyHero ? "" : " is-hidden"}`}
        >
          <h1>
            규정을 찾는 챗봇이 아니라,
            <br />
            업무를 끝내는 Agent
          </h1>

          <p>
            인사규정 질문에 근거를 들어 답하고,
            급여 변동을 설명하고, 요청서를 만들어
            승인까지 연결합니다.
          </p>
        </section>
      )}

      {/* 연결 설정 */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-[360px] space-y-4 rounded-2xl bg-white p-5">

            <h2 className="text-sm font-extrabold">
              연결 설정
            </h2>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                백엔드 API 주소
              </label>

              <input
                readOnly
                value={API_URL}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">
                Employee ID (로그인 연동 정보)
              </label>

              <input
                readOnly
                value={EMPLOYEE_ID}
                placeholder="Employee ID 미설정"
                className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              />
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="w-full rounded-xl bg-[#5949df] py-3 text-xs font-bold text-white"
            >
              닫기
            </button>

          </div>
        </div>
      )}
    </>
  );
}