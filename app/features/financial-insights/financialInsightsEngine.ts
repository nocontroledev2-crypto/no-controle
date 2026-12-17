import type {
  Period,
} from "../../context/periodTypes";

import {
  resolveFinancialPeriod,
} from "./periodResolver";

import {
  buildFinancialSnapshot,
} from "./financialSnapshot";

import {
  compareFinancialSnapshots,
} from "./financialComparison";

import {
  detectComparisonCandidates,
  detectSnapshotCandidates,
} from "./insightDetectors";

import {
  rankInsightCandidates,
} from "./insightRanking";

import {
  presentInsightCandidates,
} from "./insightPresentation";

import type {
  FinancialRecord,
} from "./financialRecord";

import type {
  FinancialComparison,
  FinancialDateRange,
  FinancialSnapshot,
  ResolvedFinancialPeriod,
} from "./types";

function formatDateKey(
  date: Date
): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function endOfWeek(
  date: Date
): Date {
  const result = new Date(date);
  const day = result.getDay();

  const daysUntilSunday =
    day === 0
      ? 0
      : 7 - day;

  result.setDate(
    result.getDate() +
    daysUntilSunday
  );

  result.setHours(
    0,
    0,
    0,
    0
  );

  return result;
}

function resolveCurrentSnapshotPeriod(
  period: Period,
  comparableRange:
    FinancialDateRange,
  today: Date
): FinancialDateRange {
  const reference = new Date(today);

  reference.setHours(
    0,
    0,
    0,
    0
  );

  if (period === "week") {
    return {
      ...comparableRange,
      endDate:
        formatDateKey(
          endOfWeek(reference)
        ),
    };
  }

  if (period === "month") {
    return {
      ...comparableRange,
      endDate:
        formatDateKey(
          new Date(
            reference.getFullYear(),
            reference.getMonth() + 1,
            0
          )
        ),
    };
  }

  if (period === "year") {
    return {
      ...comparableRange,
      endDate:
        formatDateKey(
          new Date(
            reference.getFullYear(),
            11,
            31
          )
        ),
    };
  }

  return comparableRange;
}

import type {
  InsightCandidate,
} from "./insightCandidate";

import type {
  InsightPresentation,
} from "./insightPresentation";

function resolvePreviousSnapshotPeriod(
 period: Period,
 comparableRange: FinancialDateRange
): FinancialDateRange {
 const [
 yearText,
 monthText,
 dayText,
 ] = comparableRange.startDate.split("-");

 const year = Number(yearText);
 const month = Number(monthText);
 const day = Number(dayText);

 if (period === "week") {
 return {
 ...comparableRange,
 label: "Semana passada",
 endDate:
 formatDateKey(
 endOfWeek(
 new Date(year, month - 1, day)
 )
 ),
 };
 }

 if (period === "month") {
 return {
 ...comparableRange,
 label:
 comparableRange.label.replace(
 "Mesmo intervalo de ",
 ""
 ),
 endDate:
 formatDateKey(
 new Date(year, month, 0)
 ),
 };
 }

 if (period === "year") {
 return {
 ...comparableRange,
 label:
 comparableRange.label.replace(
 "Mesmo intervalo de ",
 ""
 ),
 endDate:
 formatDateKey(
 new Date(year, 11, 31)
 ),
 };
 }

 return comparableRange;
}

export type RunFinancialInsightsParams = {
  records: FinancialRecord[];
  period: Period;
  today: Date;
  customStartDate?: string | null;
  customEndDate?: string | null;
  insightLimit?: number;
};

export type FinancialInsightsResult = {
  period: ResolvedFinancialPeriod;
  currentSnapshot: FinancialSnapshot;
  previousSnapshot:
    FinancialSnapshot | null;
  comparison: FinancialComparison;
  allCandidates: InsightCandidate[];
  rankedCandidates: InsightCandidate[];
  insights: InsightPresentation[];
};

export function runFinancialInsights({
  records,
  period,
  today,
  customStartDate,
  customEndDate,
  insightLimit = 4,
}: RunFinancialInsightsParams):
  FinancialInsightsResult {
  const resolvedPeriod =
    resolveFinancialPeriod({
      period,
      today,
      customStartDate,
      customEndDate,
    });

  const currentSnapshotPeriod =
    resolveCurrentSnapshotPeriod(
      period,
      resolvedPeriod.current,
      today
    );

  const currentSnapshot =
    buildFinancialSnapshot({
      records,
      period:
        currentSnapshotPeriod,
      today,
    });

 const previousSnapshotPeriod =
 resolvedPeriod.previous
 ? resolvePreviousSnapshotPeriod(
 period,
 resolvedPeriod.previous
 )
 : null;

 const previousSnapshot =
 previousSnapshotPeriod
 ? buildFinancialSnapshot({
 records,
 period:
 previousSnapshotPeriod,
 today,
 })
 : null;

  const comparison =
    compareFinancialSnapshots({
      current:
        currentSnapshot,
      previous:
        previousSnapshot,
    });

  const allCandidates = [
    ...detectSnapshotCandidates({
      snapshot:
        currentSnapshot,
    }),
    ...detectComparisonCandidates({
 dataMode: "all_records",
      comparison,
    }),
  ];

  const rankedCandidates =
    rankInsightCandidates(
      allCandidates,
      {
        limit: insightLimit,
      }
    );

  const insights =
    presentInsightCandidates(
      rankedCandidates
    );

  return {
    period:
      resolvedPeriod,
    currentSnapshot,
    previousSnapshot,
    comparison,
    allCandidates,
    rankedCandidates,
    insights,
  };
}
