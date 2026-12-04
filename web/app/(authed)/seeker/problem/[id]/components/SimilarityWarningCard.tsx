"use client";

import { GitCompareArrows } from "lucide-react";

interface SimilarityWarningCardProps {
  HistoricalProblemId: string;
  HistoricalTitle: string;
  SimilarityPercentage: number;
  onCompare: (id: string) => void;
  /** Tour anchor for the guided tutorial; set on the first card only. */
  compareTourId?: string;
}

export default function SimilarityWarningCard({
  HistoricalProblemId,
  HistoricalTitle,
  SimilarityPercentage,
  onCompare,
  compareTourId,
}: SimilarityWarningCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 hover:shadow-lg transition-all">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="inline-flex items-center px-3 py-1 bg-accent/10 text-accent rounded-full text-sm font-medium border border-accent/20">
              {Math.round(SimilarityPercentage)}% Match
            </span>
            {SimilarityPercentage >= 95 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                Potential Duplicate
              </span>
            )}
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-2 break-words">
            {HistoricalTitle}
          </h4>
        </div>

        <div className="flex flex-row gap-2 sm:flex-col sm:w-36 shrink-0">
          <button
            onClick={() => window.open(`/seeker/problem/${HistoricalProblemId}`, "_blank")}
            className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg transition-colors"
          >
            View Details
          </button>
          <button
            onClick={() => onCompare(HistoricalProblemId)}
            data-tour={compareTourId}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-accent hover:bg-secondary text-white font-semibold rounded-lg transition-colors"
          >
            <GitCompareArrows className="w-4 h-4" />
            Compare
          </button>
        </div>
      </div>
    </div>
  );
}
