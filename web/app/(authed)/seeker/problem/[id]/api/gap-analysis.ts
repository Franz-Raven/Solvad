import { apiRequest } from "@/lib/api";

/** One row of the side-by-side checklist: a feature and which problem includes it. */
export interface FeatureComparisonItem {
  feature: string;
  inNewProblem: boolean;
  inHistoricalProblem: boolean;
}

export interface GapAnalysisResponse {
  executiveSummary: string;
  featureDifferences: string[];
  technicalDeviations: string[];
  uniqueContributions: string[];
  recommendation: string;
  // Optional: absent when talking to a backend that predates the side-by-side report.
  featureComparison?: FeatureComparisonItem[];
  featureSimilarities?: string[];
}

export async function fetchGapAnalysis(
  newProblemId: string,
  historicalProblemId: string,
  refresh = false
): Promise<GapAnalysisResponse> {
  const url = `/gap-analysis?newProblemId=${newProblemId}&historicalProblemId=${historicalProblemId}${refresh ? '&refresh=true' : ''}`;
  return apiRequest<GapAnalysisResponse>(url, { method: "GET" });
}
