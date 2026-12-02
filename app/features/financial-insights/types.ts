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
