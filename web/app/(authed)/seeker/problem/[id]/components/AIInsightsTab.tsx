"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { fetchSimilarityInsights } from "@/app/(authed)/seeker/problem/[id]/api/similarity";
import type { SimilarityMatch } from "@/types/similarity";
import SimilarityWarningCard from "./SimilarityWarningCard";
import { fetchGapAnalysis, GapAnalysisResponse } from "@/app/(authed)/seeker/problem/[id]/api/gap-analysis";
import GapAnalysisView from "./GapAnalysisView";

interface AIInsightsTabProps {
  problemId: string;
  problemTitle?: string;
}

export default function AIInsightsTab({ problemId, problemTitle }: AIInsightsTabProps) {
  const [loading, setLoading] = useState(true);
  const [hasDuplicates, setHasDuplicates] = useState(false);
  const [similarProjects, setSimilarProjects] = useState<SimilarityMatch[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Report view: set while comparing against one similar problem.
  const [comparing, setComparing] = useState<SimilarityMatch | null>(null);
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysisResponse | null>(null);
  const [gapLoading, setGapLoading] = useState(false);
  const [gapError, setGapError] = useState<string | null>(null);
  const [gapRefreshing, setGapRefreshing] = useState(false);

  // Ignores responses for a comparison the user already left (Back, or a different Compare).
  const requestSeq = useRef(0);

  useEffect(() => {
    fetchSimilarity();
  }, [problemId]);

  const fetchSimilarity = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSimilarityInsights(problemId);
      setHasDuplicates(data.hasDuplicates);
      setSimilarProjects(data.similarProjects || []);
    } catch (err) {
      setError(
        "AI Similarity Insights temporarily unavailable. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  };

  const loadGapAnalysis = async (historicalId: string, refresh = false) => {
    const seq = ++requestSeq.current;
    setGapError(null);
    if (refresh) setGapRefreshing(true);
    else setGapLoading(true);

    try {
      const result = await fetchGapAnalysis(problemId, historicalId, refresh);
      if (seq === requestSeq.current) setGapAnalysis(result);
    } catch (err) {
      if (seq === requestSeq.current) {
        setGapError(err instanceof Error ? err.message : "Failed to load gap analysis");
      }
    } finally {
      if (seq === requestSeq.current) {
        setGapLoading(false);
        setGapRefreshing(false);
      }
    }
  };

  const handleCompare = (historicalId: string) => {
    const match = similarProjects.find((p) => p.HistoricalProblemId === historicalId);
    if (!match) return;
    setComparing(match);
    setGapAnalysis(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    loadGapAnalysis(historicalId);
  };

  const handleBack = () => {
    requestSeq.current++; // drop any in-flight result
    setComparing(null);
    setGapAnalysis(null);
    setGapError(null);
    setGapLoading(false);
    setGapRefreshing(false);
  };

  if (comparing) {
    return (
      <div className="space-y-6">
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-accent transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Similar Problems
        </button>

        {gapLoading && (
          <div className="flex flex-col items-center justify-center min-h-[50vh]">
            <div className="w-16 h-16 border-4 border-secondary border-t-transparent rounded-full animate-spin mb-6"></div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Comparing Problems...</h2>
            <p className="text-muted-foreground text-center max-w-md">
              AI is comparing your problem with &ldquo;{comparing.HistoricalTitle}&rdquo; feature by feature.
              This can take up to a minute.
            </p>
          </div>
        )}

        {!gapLoading && gapError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-red-700 font-medium">Gap analysis is unavailable right now.</p>
            <p className="text-sm text-red-600 mt-1">{gapError}</p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                onClick={handleBack}
                className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => loadGapAnalysis(comparing.HistoricalProblemId)}
                className="px-4 py-2 bg-accent text-white rounded-lg hover:bg-secondary transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {!gapLoading && !gapError && gapAnalysis && (
          <GapAnalysisView
            data={gapAnalysis}
            newProblemTitle={problemTitle}
            historicalTitle={comparing.HistoricalTitle}
            similarityPercentage={comparing.SimilarityPercentage}
            onRefresh={() => loadGapAnalysis(comparing.HistoricalProblemId, true)}
            isRefreshing={gapRefreshing}
          />
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-accent rounded-full animate-spin" />
        <p className="mt-4 text-gray-600">
          Analyzing against historical capstones...
        </p>
        <p className="text-sm text-gray-400 mt-1">
          This may take a few moments
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <svg
          className="w-12 h-12 text-red-500 mx-auto mb-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p className="text-red-700">{error}</p>
        <button
          onClick={fetchSimilarity}
          className="mt-4 px-4 py-2 bg-accent text-white rounded-lg hover:bg-secondary transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!hasDuplicates || similarProjects.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center" data-tour="insights-unique">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-8 h-8 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Verified Unique
        </h3>
        <p className="text-gray-600 max-w-md mx-auto">
          No highly similar problems found in the repository. This appears to be
          an original problem statement.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4" data-tour="insights-duplicate">
        <div className="flex gap-3">
          <svg
            className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div>
            <h3 className="font-semibold text-gray-900">
              Similar Problems Detected
            </h3>
            <p className="text-sm text-gray-700">
              Found {similarProjects.length} project
              {similarProjects.length > 1 ? "s" : ""} with ≥65% semantic
              similarity. Press <strong>Compare</strong> on a project to see a
              side-by-side gap analysis.
            </p>
          </div>
        </div>
      </div>

      {similarProjects.map((project, index) => (
        <SimilarityWarningCard
          key={project.HistoricalProblemId}
          HistoricalProblemId={project.HistoricalProblemId}
          HistoricalTitle={project.HistoricalTitle}
          SimilarityPercentage={project.SimilarityPercentage}
          onCompare={handleCompare}
          compareTourId={index === 0 ? "insights-gap" : undefined}
        />
      ))}
    </div>
  );
}
