
"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { onboardingPages } from "@/config/onboarding";

interface OnboardingScreenProps {
  step: number;
}

export default function OnboardingScreen({
  step,
}: OnboardingScreenProps) {
  const router = useRouter();

  const page = onboardingPages[step - 1];
  const total = onboardingPages.length;

  const touchStartX = useRef(0);

  const goToStep = (nextStep: number) => {
    if (nextStep >= 1 && nextStep <= total) {
      router.push(`/onboarding/${nextStep}`);
    }
  };

  const handleStart = () => {
    localStorage.setItem(
      "hr-flow-onboarding",
      "true"
    );

    router.replace("/home");
  };

  return (
    <main
      className="hr-mobile hr-gradient hr-onboarding"
      onTouchStart={(e) => {
        touchStartX.current =
          e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const distance =
          touchStartX.current -
          e.changedTouches[0].clientX;

        if (distance > 60) {
          goToStep(step + 1);
        } else if (distance < -60) {
          goToStep(step - 1);
        }
      }}
    >
      {/* 상단 브랜드 영역 */}
      <header className="hr-onboarding-header">
        <div className="hr-onboarding-brand">
          <div className="hr-brand-icon">
            <span />
          </div>

          <span>HR FLOW AGENT</span>
        </div>

        <button
          type="button"
          onClick={handleStart}
          className="hr-skip-button"
        >
          건너뛰기
        </button>
      </header>

      {/* 온보딩 콘텐츠 */}
      <section
        key={step}
        className="hr-onboarding-content"
      >
        {page.icon && (
          <div className="hr-onboarding-icon">
            {page.icon}
          </div>
        )}

        <h1>{page.title}</h1>

        <p>{page.description}</p>
      </section>

      {/* 이전 화면 */}
      {step > 1 && (
        <button
          type="button"
          aria-label="이전 화면"
          className="hr-onboarding-arrow hr-arrow-left"
          onClick={() => goToStep(step - 1)}
        >
          <ChevronLeft size={18} />
        </button>
      )}

      {/* 다음 화면 */}
      {step < total && (
        <button
          type="button"
          aria-label="다음 화면"
          className="hr-onboarding-arrow hr-arrow-right"
          onClick={() => goToStep(step + 1)}
        >
          <ChevronRight size={18} />
        </button>
      )}

      {/* 하단 영역 */}
      <footer className="hr-onboarding-footer">

        {/* 페이지 인디케이터 */}
        <div className="hr-onboarding-indicators">
          {onboardingPages.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-label={`${item.id}번 온보딩`}
              aria-current={
                step === item.id ? "step" : undefined
              }
              className="hr-indicator-button"
              onClick={() => goToStep(item.id)}
            >
              <span
                className={
                  step === item.id
                    ? "hr-indicator active"
                    : "hr-indicator"
                }
              />
            </button>
          ))}
        </div>

        {/* 시작하기 */}
        <button
          type="button"
          className="hr-onboarding-start"
          onClick={handleStart}
        >
          시작하기
        </button>

      </footer>
    </main>
  );
}
