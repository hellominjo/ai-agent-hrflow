
"use client";

import AgentLayout from "@/components/common/AgentLayout";

import PolicyChat from "@/components/policy/PolicyChat";

export default function HomePage() {
  return (

       <AgentLayout
          title="인사규정 Q&A"
          subtitle="Policy Agent · RAG 규정 검색"
        >
          <PolicyChat />
      </AgentLayout>
  );
}
