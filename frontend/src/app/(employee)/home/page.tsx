
"use client";

import { useState } from "react";
import { X } from "lucide-react";

import PolicyHero from "@/components/policy/Hero";
import PolicyChat from "@/components/policy/PolicyChat";
import BottomNav from "@/components/common/BottomNav";

export default function HomePage() {

  const [showSettings, setShowSettings] =
    useState(false);

  const apiUrl =
    process.env.AGENT_API_URL ||
    "http://localhost:8000";

  return (
    <main className="hr-mobile hr-home">

      <PolicyHero
        onSettings={() => setShowSettings(true)}
      />

      <PolicyChat />

      <BottomNav />

      {showSettings && (
        <div
          className="hr-modal-overlay"
          onClick={() => setShowSettings(false)}
        >

          <section
            className="hr-modal"
            role="dialog"
            aria-modal="true"
            aria-label="연결 설정"
            onClick={(e) => e.stopPropagation()}
          >

            <header>
              <h2>연결 설정</h2>

              <button
                type="button"
                aria-label="닫기"
                onClick={() =>
                  setShowSettings(false)
                }
              >
                <X size={20} />
              </button>
            </header>

            <label>Backend API URL</label>

            <input
              className="hr-input"
              value={apiUrl}
              readOnly
            />

            <p>
              API 연결 주소는 .env.local에서
              변경할 수 있습니다.
            </p>

            <button
              className="hr-button w-full"
              onClick={() =>
                setShowSettings(false)
              }
            >
              확인
            </button>

          </section>

        </div>
      )}

    </main>
  );
}
