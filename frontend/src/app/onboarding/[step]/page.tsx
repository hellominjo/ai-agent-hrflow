
import { notFound } from "next/navigation";

import OnboardingScreen from "@/components/Onboarding";
import { onboardingPages } from "@/config/onboarding";

interface PageProps {
  params: Promise<{
    step: string;
  }>;
}

export function generateStaticParams() {
  return onboardingPages.map((page) => ({
    step: String(page.id),
  }));
}

export default async function OnboardingPage({
  params,
}: PageProps) {
  const { step } = await params;
  const currentStep = Number(step);

  if (
    !Number.isInteger(currentStep) ||
    currentStep < 1 ||
    currentStep > onboardingPages.length
  ) {
    notFound();
  }

  return (
    <OnboardingScreen step={currentStep} />
  );
}
