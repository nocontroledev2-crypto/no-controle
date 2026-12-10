import type {
  InsightCandidate,
} from "./insightCandidate";

import type {
  FinancialComparison,
  FinancialGroupChange,
  FinancialSnapshot,
} from "./types";

export type FinancialInsightsDataMode =
 | "all_records"
 | "to_date";

type DetectComparisonCandidatesParams = {
  comparison: FinancialComparison;
 dataMode?: FinancialInsightsDataMode;
  minimumAmountDelta?: number;
  minimumPercentageDelta?: number;
};

type DetectSnapshotCandidatesParams = {
  snapshot: FinancialSnapshot;
};

function isRelevantChange(
  change: FinancialGroupChange,
  minimumAmountDelta: number,
  minimumPercentageDelta: number
): boolean {
  const absoluteAmount =
    Math.abs(change.amountDelta);

  const absolutePercentage =
    Math.abs(
      change.percentageDelta ?? 0
    );

  return (
    change.comparable &&
    absoluteAmount >=
      minimumAmountDelta &&
    (
      absolutePercentage >=
        minimumPercentageDelta ||
      absoluteAmount >= 50
    )
  );
}

function comparisonCandidate(
  change: FinancialGroupChange,
  type:
    | "largest_increase"
    | "largest_decrease",
  score: number
): InsightCandidate {
  return {
    id:
      `${type}:${change.name}`,
    type,
    subject: change.name,
    primaryValue:
      change.amountDelta,
    secondaryValue:
      change.percentageDelta,
    percentageValue:
      change.percentageDelta,
    currentAmount:
      change.currentAmount,
    previousAmount:
      change.previousAmount,
    confidence: "calculated",
    visual: "comparison_bars",
    score,
    evidence: [
      `current:${change.currentAmount}`,
      `previous:${change.previousAmount}`,
      `delta:${change.amountDelta}`,
    ],
    metadata: {
      shareDelta:
        change.shareDelta,
      presence:
        change.presence,
    },
  };
}

export function detectComparisonCandidates({
  comparison,
 dataMode = "all_records",
  minimumAmountDelta = 10,
  minimumPercentageDelta = 5,
}: DetectComparisonCandidatesParams):
  InsightCandidate[] {
 const comparisonSection =
 dataMode === "all_records"
 ? comparison.allRecords
 : comparison.realized;

 if (
 !comparison.comparable ||
 !comparisonSection
 ) {
 return [];
 }


  const candidates:
    InsightCandidate[] = [];

  const increase =
    comparisonSection
      .largestIncrease;

  if (
    increase &&
    isRelevantChange(
      increase,
      minimumAmountDelta,
      minimumPercentageDelta
    )
  ) {
    candidates.push(
      comparisonCandidate(
        increase,
        "largest_increase",
        85
      )
    );
  }

  const decrease =
    comparisonSection
      .largestDecrease;

  if (
    decrease &&
    isRelevantChange(
      decrease,
      minimumAmountDelta,
      minimumPercentageDelta
    )
  ) {
    candidates.push(
      comparisonCandidate(
        decrease,
        "largest_decrease",
        90
      )
    );
  }

  const unchanged =
    comparisonSection
      .unchanged[0];

  if (unchanged) {
    candidates.push({
      id:
        `unchanged_value:${unchanged.name}`,
      type: "unchanged_value",
      subject: unchanged.name,
      primaryValue:
        unchanged.currentAmount,
      secondaryValue: null,
      percentageValue: 0,
      currentAmount:
        unchanged.currentAmount,
      previousAmount:
        unchanged.previousAmount,
      confidence: "confirmed",
      visual: "status",
      score: 45,
      evidence: [
        `current:${unchanged.currentAmount}`,
        `previous:${unchanged.previousAmount}`,
      ],
      metadata: {
        presence:
          unchanged.presence,
      },
    });
  }

  for (
    const group of
    comparisonSection.groups
  ) {
    if (
      group.presence === "both"
    ) {
      continue;
    }

    candidates.push({
      id:
        `missing_comparison_base:${group.name}`,
      type:
        "missing_comparison_base",
      subject: group.name,
      primaryValue:
        group.currentAmount > 0
          ? group.currentAmount
          : group.previousAmount,
      secondaryValue: null,
      percentageValue: null,
      currentAmount:
        group.currentAmount,
      previousAmount:
        group.previousAmount,
      confidence:
        "needs_confirmation",
      visual: "status",
      score: 35,
      evidence: [
        `presence:${group.presence}`,
      ],
      metadata: {
        presence:
          group.presence,
        comparable: false,
      },
    });
  }

  return candidates.sort(
    (a, b) =>
      b.score - a.score
  );
}

export function detectSnapshotCandidates({
  snapshot,
}: DetectSnapshotCandidatesParams):
  InsightCandidate[] {
  const candidates:
    InsightCandidate[] = [];

  if (
    snapshot.scheduled.total > 0 &&
    snapshot.scheduled.records > 1 &&
    snapshot.scheduled.activeDates === 1
  ) {
    candidates.push({
      id:
        "scheduled_concentration:single_date",
      type:
        "scheduled_concentration",
      subject:
        snapshot.period.label,
      primaryValue:
        snapshot.scheduled.total,
      secondaryValue:
        snapshot.scheduled.records,
      percentageValue: null,
      currentAmount:
        snapshot.scheduled.total,
      previousAmount: null,
      confidence: "confirmed",
      visual: "number",
      score: 95,
      evidence: [
        `scheduled_total:${snapshot.scheduled.total}`,
        `scheduled_records:${snapshot.scheduled.records}`,
        "active_dates:1",
      ],
      metadata: {
        activeDates: 1,
        records:
          snapshot.scheduled.records,
      },
    });
  }

  const dominantCategory =
    snapshot.scheduled
      .byCategory[0];

  if (
    dominantCategory &&
    dominantCategory.amount > 0 &&
    dominantCategory.share >= 50
  ) {
    candidates.push({
      id:
        `scheduled_category_dominance:${dominantCategory.name}`,
      type:
        "scheduled_category_dominance",
      subject:
        dominantCategory.name,
      primaryValue:
        dominantCategory.amount,
      secondaryValue:
        snapshot.scheduled.total,
      percentageValue:
        dominantCategory.share,
      currentAmount:
        dominantCategory.amount,
      previousAmount: null,
      confidence: "calculated",
      visual: "composition_bar",
      score: 80,
      evidence: [
        `category_amount:${dominantCategory.amount}`,
        `scheduled_total:${snapshot.scheduled.total}`,
        `share:${dominantCategory.share}`,
      ],
      metadata: {
        records:
          dominantCategory.records,
      },
    });
  }

  return candidates.sort(
    (a, b) =>
      b.score - a.score
  );
}
