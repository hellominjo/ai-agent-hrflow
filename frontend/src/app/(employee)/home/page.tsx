
"use client";

import { useState } from "react";
import AgentLayout from "@/components/common/AgentLayout";

import PolicyChat from "@/components/policy/PolicyChat";

export default function HomePage() {
  const [showPolicyHero, setShowPolicyHero] = useState(true);

  return (

       <AgentLayout
          title="인사규정 Q&A"
          subtitle="Policy Agent · RAG 규정 검색"
          showPolicyHero={showPolicyHero}
        >
          <PolicyChat onFirstQuestion={() => setShowPolicyHero(false)} />
      </AgentLayout>
  );
}
