"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import Header from "@/components/common/Header";
import PageHeader from "@/components/common/PageHeader";
import EmployeeInfo from "@/components/common/EmployeeInfo";
import BottomNav from "@/components/common/BottomNav";

interface Props {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onRefresh?: () => void;
  showEmployee?: boolean;
  showPolicyHero?: boolean;
}

export default function AgentLayout({
  title,
  subtitle,
  children,
  onRefresh,
  showEmployee = true,
  showPolicyHero = true,
}: Props) {
  const pathname = usePathname();

  return (
    <div className="hr-mobile agent-layout">
      <Header showPolicyHero={showPolicyHero} />

      <PageHeader
        title={title}
        subtitle={subtitle}
        onRefresh={onRefresh}
      />

      {showEmployee && pathname !== "/home" && <EmployeeInfo />}

      <main className="flex w-full min-w-0 max-w-full
                 min-h-0 flex-1 flex-col
                 items-stretch self-stretch
                 overflow-hidden">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}