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
  realized: FinancialSnapshotSection;
  scheduled: FinancialSnapshotSection;
  projectedTotal: number;
  quality: FinancialSnapshotQuality;
};
