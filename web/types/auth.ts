export type UserRole = "SOLVER" | "SEEKER" | "ADMIN";

export interface AuthResponse {
  token: string;
  userId: string;
  email: string;
  role: UserRole;
  profileUrl?: string;
  profileComplete?: boolean;
  onboardingPromptSeen?: boolean;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  institution?: string;
  degreeProgram?: string;
  organizationName?: string;
  profileUrl?: string;
  onboardingPromptSeen?: boolean;
}

// Common registration fields
export interface BaseRegisterPayload {
  email: string;
  password: string;
}

// Solver-specific registration
export interface SolverRegisterPayload extends BaseRegisterPayload {
  firstName: string;
  lastName: string;
  institution: string;
  degreeProgram: string;
  skills?: string;
}

export interface SolverProfilePayload {
  firstName: string;
  lastName: string;
  institution: string;
  degreeProgram: string;
  skills?: string;
}

export interface GoogleAuthResult {
  profileComplete: boolean;
  email: string;
  firstName: string;
  lastName: string;
  authResponse: AuthResponse | null;
}

// Seeker-specific registration
export interface SeekerRegisterPayload extends BaseRegisterPayload {
  organizationName: string;
  contactPerson: string;
  contactNumber?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ErrorResponse {
  error?: string;
  message?: string;
}
