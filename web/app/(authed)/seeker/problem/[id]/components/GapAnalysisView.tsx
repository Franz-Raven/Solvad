"use client";

import { FeatureComparisonItem, GapAnalysisResponse } from "../api/gap-analysis";
import {
  FileText,
  Brain,
  ListChecks,
  TrendingUp,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  SquareCheck,
  Square,
  GitCompareArrows,
  Link2,
} from "lucide-react";

function cleanMarkdown(text: string): string {
  if (!text) return text;
  return text
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/\*/g, "")
    .replace(/`/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

interface GapAnalysisViewProps {
  data: GapAnalysisResponse;
  newProblemTitle?: string;
  historicalTitle?: string;
  similarityPercentage?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function GapAnalysisView({
  data,
  newProblemTitle,
  historicalTitle,
  similarityPercentage,
  onRefresh,
  isRefreshing = false,
}: GapAnalysisViewProps) {
  const isUnique = (data.recommendation ?? "").toLowerCase().includes("yes");
  const comparison = data.featureComparison ?? [];
  const similarities = data.featureSimilarities ?? [];

  if (isRefreshing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-16 h-16 border-4 border-secondary border-t-transparent rounded-full animate-spin mb-6"></div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Refreshing Analysis...</h2>
        <p className="text-muted-foreground text-center max-w-md">
          AI is re-running the comparison. This can take up to a minute.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-linear-to-r from-accent/10 to-primary-foreground/5 rounded-xl p-6 border border-accent/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-accent/20 rounded-lg">
              <FileText className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Gap Analysis Report</h3>
              <p className="text-sm text-gray-600 mt-0.5">
                Side-by-side comparison between your problem and a historical capstone
              </p>
            </div>
          </div>
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh Analysis
            </button>
          )}
        </div>
      </div>

      {/* The two problems, side by side */}
      <div className="grid gap-4 md:grid-cols-2">
        <ProblemHeaderCard label="Your Problem" title={newProblemTitle ?? "This problem"} />
        <ProblemHeaderCard
          label="Similar Problem"
          title={historicalTitle ?? "Historical problem"}
          badge={similarityPercentage !== undefined ? `${Math.round(similarityPercentage)}% Match` : undefined}
        />
      </div>

      {/* Executive Summary */}
      <CardWithIcon icon={Brain} title="Executive Summary">
        <p className="text-gray-700 leading-relaxed">{cleanMarkdown(data.executiveSummary)}</p>
      </CardWithIcon>

      <FeatureComparisonCard items={comparison} />

      <FeatureSimilaritiesCard items={similarities} />

      <ListCard icon={ListChecks} title="Feature Differences" items={data.featureDifferences ?? []} />
      <ListCard icon={TrendingUp} title="Technical Deviations" items={data.technicalDeviations ?? []} />
      <ListCard icon={Lightbulb} title="Unique Contributions" items={data.uniqueContributions ?? []} />

      {/* Recommendation */}
      <div
        className={`rounded-xl border-l-4 shadow-md overflow-hidden ${
          isUnique
            ? "border-green-500 bg-linear-to-r from-green-50 to-white"
            : "border-yellow-500 bg-linear-to-r from-yellow-50 to-white"
        }`}
      >
        <div className="p-6">
          <div className="flex items-start gap-3">
            <div className="shrink-0">
              {isUnique ? (
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              ) : (
                <AlertCircle className="w-6 h-6 text-yellow-600" />
              )}
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">Recommendation</h4>
              <p className="text-gray-700">{cleanMarkdown(data.recommendation)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProblemHeaderCard({ label, title, badge }: { label: string; title: string; badge?: string }) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 p-5 min-w-0">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</span>
        {badge && (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-accent/10 text-accent rounded-full text-xs font-medium border border-accent/20">
            {badge}
          </span>
        )}
      </div>
      <p className="font-semibold text-gray-900 break-words">{title}</p>
    </div>
  );
}

/** Checklist table: one row per feature, a checkbox column for each problem. Grows with the row count. */
function FeatureComparisonCard({ items }: { items: FeatureComparisonItem[] }) {
  const shared = items.filter((i) => i.inNewProblem && i.inHistoricalProblem).length;
  const onlyYours = items.filter((i) => i.inNewProblem && !i.inHistoricalProblem).length;
  const onlyTheirs = items.filter((i) => !i.inNewProblem && i.inHistoricalProblem).length;

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
      <div className="border-b border-gray-100 bg-gray-50/50 px-6 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="w-5 h-5 text-accent" />
          <h4 className="font-semibold text-gray-900">Side-by-Side Feature Comparison</h4>
        </div>
        {items.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">{shared} shared</span>
            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">{onlyYours} only yours</span>
            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">{onlyTheirs} only theirs</span>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-6 text-gray-500 italic">
          No feature comparison available. Use Refresh Analysis to generate one.
        </div>
      ) : (
        <div role="table" aria-label="Feature comparison">
          <div
            role="row"
            className="grid grid-cols-[minmax(0,1fr)_5rem_5rem] sm:grid-cols-[minmax(0,1fr)_8rem_8rem] gap-2 px-6 py-2 border-b border-gray-100 text-xs font-semibold uppercase tracking-wide text-gray-500"
          >
            <span role="columnheader">Feature</span>
            <span role="columnheader" className="text-center">Your Problem</span>
            <span role="columnheader" className="text-center">Similar</span>
          </div>
          {items.map((item, idx) => {
            const isShared = item.inNewProblem && item.inHistoricalProblem;
            return (
              <div
                key={idx}
                role="row"
                className={`grid grid-cols-[minmax(0,1fr)_5rem_5rem] sm:grid-cols-[minmax(0,1fr)_8rem_8rem] gap-2 items-center px-6 py-3 border-b border-gray-100 last:border-b-0 ${
                  isShared ? "bg-accent/5" : ""
                }`}
              >
                <span role="cell" className="text-gray-800 break-words">{cleanMarkdown(item.feature)}</span>
                <CheckMark checked={item.inNewProblem} />
                <CheckMark checked={item.inHistoricalProblem} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span role="cell" className="flex justify-center">
      {checked ? (
        <SquareCheck className="w-5 h-5 text-accent" aria-hidden="true" />
      ) : (
        <Square className="w-5 h-5 text-gray-300" aria-hidden="true" />
      )}
      <span className="sr-only">{checked ? "Included" : "Not included"}</span>
    </span>
  );
}

/** What both problems share. A single item spans the full width; two or more flow into two columns. */
function FeatureSimilaritiesCard({ items }: { items: string[] }) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
      <div className="border-b border-gray-100 bg-gray-50/50 px-6 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-accent" />
          <h4 className="font-semibold text-gray-900">Feature Similarities</h4>
        </div>
        {items.length > 0 && (
          <span className="text-xs font-medium text-gray-500">
            {items.length} {items.length === 1 ? "similarity" : "similarities"}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <div className="p-6 text-gray-500 italic">No meaningful similarities identified.</div>
      ) : (
        <div className={`p-6 grid gap-3 ${items.length > 1 ? "md:grid-cols-2" : ""}`}>
          {items.map((item, idx) => (
            <div key={idx} className="flex gap-3 rounded-lg border border-accent/20 bg-accent/5 p-4">
              <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <p className="text-gray-700">{cleanMarkdown(item)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CardWithIcon({
  icon: Icon,
  title,
  iconColor = "text-accent",
  children,
}: {
  icon: React.ElementType;
  title: string;
  iconColor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="border-b border-gray-100 bg-gray-50/50 px-6 py-3 flex items-center gap-2">
        <Icon className={`w-5 h-5 ${iconColor}`} />
        <h4 className="font-semibold text-gray-900">{title}</h4>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function ListCard({
  icon: Icon,
  title,
  items,
}: {
  icon: React.ElementType;
  title: string;
  items: string[];
}) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="border-b border-gray-100 bg-gray-50/50 px-6 py-3 flex items-center gap-2">
        <Icon className="w-5 h-5 text-accent" />
        <h4 className="font-semibold text-gray-900">{title}</h4>
      </div>
      {items.length === 0 ? (
        <div className="p-6 text-gray-500 italic">No items identified</div>
      ) : (
        <div className="p-6">
          <ul className="space-y-3">
            {items.map((item, idx) => (
              <li key={idx} className="flex gap-2 text-gray-700">
                <span className="text-accent font-bold mt-0.5">•</span>
                <span>{cleanMarkdown(item)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
