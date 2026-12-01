"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { OnboardingPrompt } from "@/components/onboarding/onboarding-prompt";
import { useAuth } from "@/context/auth-context";
import { markOnboardingSeen } from "@/lib/onboarding";
import { SOLVER_FLOWS } from "@/lib/tutorial/flows";

const SOLVER_FLOW_IDS = Object.keys(SOLVER_FLOWS);

export function OnboardingEntry() {
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const router = useRouter();

  if (!user || user.onboardingPromptSeen || hidden) return null;

  const isSolver = user.role === "SOLVER";
  const tourQuery = isSolver ? `tour=${SOLVER_FLOW_IDS}` : "tour=1";

  const completeOnboarding = async (redirectToTour: boolean) => {
    setBusy(true);
    try {
      await markOnboardingSeen();
      setUser({ ...user, onboardingPromptSeen: true });
      setHidden(true);
      if (redirectToTour) {
        router.push(`/public-tutorial?${tourQuery}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <OnboardingPrompt
      busy={busy}
      onDismiss={() => void completeOnboarding(false)}
      onSkip={() => setHidden(true)}
      onStart={() => void completeOnboarding(true)}
    />
  );
}
