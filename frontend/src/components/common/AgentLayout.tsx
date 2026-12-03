"use client";

import type { ReactNode } from "react";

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
}

export default function AgentLayout({
  title,
  subtitle,
  children,
  onRefresh,
  showEmployee = true,
}: Props) {
  return (
    <div className="hr-mobile agent-layout">
      <Header />

      <PageHeader
        title={title}
        subtitle={subtitle}
        onRefresh={onRefresh}
      />

      {showEmployee && <EmployeeInfo />}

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