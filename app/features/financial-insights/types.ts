import type {
  Period,
} from "../../context/periodTypes";

export type FinancialDirection =
  | "increase"
  | "decrease"
  | "unchanged";

export type PeriodComparisonStrategy =
  | "previous_equal_interval"
  | "previous_complete_period"
  | "same_interval_previous_year"
  | "none";

export type FinancialDateRange = {
  startDate: string;
  endDate: string;
  label: string;
  complete: boolean;
};

export type ResolvedFinancialPeriod = {
  key: Period;
  current: FinancialDateRange;
  previous: FinancialDateRange | null;
  strategy: PeriodComparisonStrategy;
};

export type FinancialChange = {
  current: number;
  previous: number;
  amountDelta: number;
  percentageDelta: number | null;
  direction: FinancialDirection;
};

export type FinancialGroup = {
  name: string;
  amount: number;
  records: number;
  share: number;
};

export type FinancialSnapshotSection = {
  total: number;
  records: number;
  activeDates: number;
  byCategory: FinancialGroup[];
  bySubcategory: FinancialGroup[];
  byPaymentMethod: FinancialGroup[];
};

export type FinancialSnapshotQuality = {
  inputRecords: number;
  acceptedRecords: number;
  outsidePeriodRecords: number;
  invalidDateRecords: number;
  invalidAmountRecords: number;
  normalizedCategoryRecords: number;
  normalizedSubcategoryRecords: number;
};

export type FinancialSnapshot = {
  period: FinancialDateRange;
 allRecords: FinancialSnapshotSection;
  realized: FinancialSnapshotSection;
  scheduled: FinancialSnapshotSection;
  projectedTotal: number;
  quality: FinancialSnapshotQuality;
};

export type FinancialGroupPresence =
  | "both"
  | "current_only"
  | "previous_only";

export type FinancialGroupChange = {
  name: string;
  currentAmount: number;
  previousAmount: number;
  amountDelta: number;
  percentageDelta: number | null;
  direction: FinancialDirection;
  currentShare: number;
  previousShare: number;
  shareDelta: number;
  presence: FinancialGroupPresence;
  comparable: boolean;
};

export type FinancialComparisonSection = {
  currentTotal: number;
  previousTotal: number;
  totalChange: FinancialChange;
  groups: FinancialGroupChange[];
  largestIncrease:
    FinancialGroupChange | null;
  largestDecrease:
    FinancialGroupChange | null;
  unchanged:
    FinancialGroupChange[];
};

export type FinancialComparison = {
  currentPeriod: FinancialDateRange;
  previousPeriod:
    FinancialDateRange | null;
  comparable: boolean;
  unavailableReason?: string;
 allRecords:
 FinancialComparisonSection | null;
  realized:
    FinancialComparisonSection | null;
  scheduled:
    FinancialComparisonSection | null;
};
