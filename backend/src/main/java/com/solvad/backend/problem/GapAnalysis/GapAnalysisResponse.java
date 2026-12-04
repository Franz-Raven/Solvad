package com.solvad.backend.problem.GapAnalysis;

import java.util.List;

public record GapAnalysisResponse(
        String executiveSummary,
        List<String> featureDifferences,
        List<String> technicalDeviations,
        List<String> uniqueContributions,
        String recommendation,
        List<FeatureComparisonItem> featureComparison,
        List<String> featureSimilarities
) {

    /** One row of the side-by-side table: a feature and which of the two problems includes it. */
    public record FeatureComparisonItem(
            String feature,
            boolean inNewProblem,
            boolean inHistoricalProblem
    ) {}

    /** Replaces missing lists (older AI replies, older cache rows) with empty lists. */
    public GapAnalysisResponse normalized() {
        return new GapAnalysisResponse(
                executiveSummary,
                orEmpty(featureDifferences),
                orEmpty(technicalDeviations),
                orEmpty(uniqueContributions),
                recommendation,
                orEmpty(featureComparison),
                orEmpty(featureSimilarities)
        );
    }

    private static <T> List<T> orEmpty(List<T> list) {
        return list == null ? List.of() : list;
    }
}
