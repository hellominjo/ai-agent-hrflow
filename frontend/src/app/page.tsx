
"use client";

import { useRouter } from "next/navigation";

export default function SplashPage() {
  const router = useRouter();

  const handleStart = () => {
    router.push("/onboarding/1");
  };

  return (
    <main className="hr-mobile hr-gradient hr-splash
                     flex flex-col items-center
                     justify-center relative">

      <div className="hr-splash-content flex flex-col
                      items-center text-center">

        <div className="hr-splash-mark w-24 h-24 rounded-[28px]
                        bg-white/15 flex items-center
                        justify-center mb-5">

          <div className="hr-splash-diamond w-9 h-9
                          bg-white rotate-45" />

        </div>

        <h1 className="hr-splash-title text-[1.7rem] font-extrabold
                       tracking-tight">
          HR FLOW AGENT
        </h1>

        <p className="hr-splash-subtitle text-sm text-white/75 mt-3">
          인사규정과 급여, HR 업무 요청을 하나로
        </p>

        {/* <div className="hr-splash-dots flex gap-1.5 mt-6" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="hr-splash-dot w-1.5 h-1.5 rounded-full bg-white/60"
            />
          ))}
        </div> */}

      </div>

      <div className="hr-splash-action absolute bottom-12
                      left-0 right-0 px-8">

        <button
          onClick={handleStart}
          className="w-full py-4 rounded-xl
                     bg-white text-[#5949DF]
                     font-bold text-sm
                     hover:bg-white/90
                     active:scale-[0.98]
                     transition-all"
        >
          시작하기
        </button>

      </div>

    </main>
  );
}
