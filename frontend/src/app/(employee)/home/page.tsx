
"use client";

import PolicyHero from "@/components/policy/Hero";
import PolicyChat from "@/components/policy/PolicyChat";

import Header from "@/components/common/Header";
import BottomNav from "@/components/common/BottomNav";

export default function HomePage() {
  return (
    <main className="hr-mobile hr-home">

      <Header />

      <PolicyHero />

      <PolicyChat />

      <BottomNav />

    </main>
  );
}
