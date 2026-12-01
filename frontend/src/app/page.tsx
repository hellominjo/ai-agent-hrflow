
"use client";

import { useRouter } from "next/navigation";

export default function SplashPage() {
  const router = useRouter();

  const handleStart = () => {
    router.push("/onboarding/1");
  };

  return (
    <main className="hr-mobile hr-gradient
                     flex flex-col items-center
                     justify-center relative">

      <div className="flex flex-col
                      items-center text-center">

        <div className="w-24 h-24 rounded-[28px]
                        bg-white/15 flex items-center
                        justify-center mb-5">

          <div className="w-9 h-9
                          bg-white rotate-45" />

        </div>

        <h1 className="text-[1.7rem] font-extrabold
                       tracking-tight">
          HR FLOW AGENT
        </h1>

        <p className="text-sm text-white/75 mt-3">
          인사규정과 급여, HR 업무 요청을 하나로
        </p>

        {/* <div className="flex gap-1.5 mt-6">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full
                         bg-white/40"
            />
          ))}
        </div> */}

      </div>

      <div className="absolute bottom-12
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
