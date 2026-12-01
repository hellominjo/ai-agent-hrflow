
"use client";

import { Settings } from "lucide-react";
import Link from "next/link";

interface PolicyHeroProps {
  onSettings: () => void;
}

export default function PolicyHero({
  onSettings,
}: PolicyHeroProps) {
  return (
    <section className="hr-policy-hero">

      <header className="hr-policy-header">
        <Link
          href="/"
          className="hr-onboarding-brand hr-policy-home-link"
          aria-label="HR Flow 홈으로 이동"
        >
          <div className="hr-brand-icon">
            <span />
          </div>

          <span>HR FLOW AGENT</span>
        </Link>

        <button
          type="button"
          className="hr-policy-settings"
          aria-label="연결 설정"
          onClick={onSettings}
        >
          <Settings size={16} />
        </button>
      </header>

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
  );
}
