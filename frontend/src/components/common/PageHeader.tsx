"use client";

import { usePathname, useRouter } from "next/navigation";
import { 
  ChevronLeft, 
  BookOpen,
  RefreshCw 
} from "lucide-react";

interface Props {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
}

export default function PageHeader({
  title,
  subtitle,
  onRefresh,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex min-h-[68px] shrink-0
                    items-center gap-3
                    border-b border-[#e5e1f4]
                    bg-white px-3 py-3">

      {/* Agent Header */}
      {pathname === "/home" ? (
        <div className="hr-agent-icon p-2">
          <BookOpen size={17} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="뒤로가기"
          className="flex h-9 w-9 shrink-0
                     items-center justify-center
                     rounded-xl border border-[#e5e1f4]
                     bg-white text-[#5949df]"
        >
          <ChevronLeft size={18} />
        </button>
      )}

      {/* 화면 제목 및 Subtitle */}
      <div className="min-w-0 flex-1">
        <h1 className="text-sm font-extrabold text-slate-900">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">
            {subtitle}
          </p>
        )}
      </div>

      {/* 새로고침 */}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          aria-label="새로고침"
          className="flex h-9 w-9 shrink-0
                     items-center justify-center
                     rounded-xl border border-[#e5e1f4]
                     bg-white text-slate-700"
        >
          <RefreshCw size={15} />
        </button>
      )}
    </div>
  );
}