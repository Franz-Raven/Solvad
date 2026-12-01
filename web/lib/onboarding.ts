import { apiRequest } from '@/lib/api';

export async function markOnboardingSeen(): Promise<void> {
    return apiRequest<void>("/users/me/onboarding", {
        method: "PATCH",
    });
}

export async function getOnboardingStatus(): Promise<{ onboardingPromptSeen: boolean }> {
    return apiRequest<{ onboardingPromptSeen: boolean }>("/users/me/onboarding");
}

