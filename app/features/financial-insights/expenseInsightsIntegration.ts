import type {
  Period,
} from "../../context/periodTypes";

import {
  expensesToFinancialRecords,
} from "./expenseAdapter";

import {
  runFinancialInsights,
} from "./financialInsightsEngine";

import type {
  ExpenseFinancialInput,
} from "./expenseAdapter";

import type {
  FinancialInsightsResult,
} from "./financialInsightsEngine";

export type RunExpenseFinancialInsightsParams = {
  expenses: ExpenseFinancialInput[];
  period: Period;
  today: Date;
  customStartDate?: string | null;
  customEndDate?: string | null;
  insightLimit?: number;
};

export function runExpenseFinancialInsights({
  expenses,
  period,
  today,
  customStartDate,
  customEndDate,
  insightLimit,
}: RunExpenseFinancialInsightsParams):
  FinancialInsightsResult {
  const records =
    expensesToFinancialRecords(
      expenses
    );

  return runFinancialInsights({
    records,
    period,
    today,
    customStartDate,
    customEndDate,
    insightLimit,
  });
}
