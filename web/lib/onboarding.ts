import { apiRequest } from '@/lib/api';

export async function markOnboardingSeen(): Promise<void> {
    return apiRequest<void>("/users/me/onboarding", {
        method: "PATCH",
    });
}
