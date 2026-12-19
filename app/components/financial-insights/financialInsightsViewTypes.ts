import type {
 FinancialInsightsResult,
} from "../../features/financial-insights/financialInsightsEngine";

export type FinancialInsightsViewMode =
 | "discoveries"
 | "compare";

export type FinancialInsightsViewProps = {
 privacyEnabled: boolean;
 result: FinancialInsightsResult;
 mode: FinancialInsightsViewMode;
 onModeChange: (
  mode: FinancialInsightsViewMode
 ) => void;
 formatMoney: (
  value: number
 ) => string;
 formatPercentage: (
  value: number
 ) => string;
 protectText: (
  text: string
 ) => string;
};
