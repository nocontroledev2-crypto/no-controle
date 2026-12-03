export type InsightCandidateType =
  | "largest_increase"
  | "largest_decrease"
  | "unchanged_value"
  | "missing_comparison_base"
  | "scheduled_concentration"
  | "scheduled_category_dominance";

export type InsightConfidence =
  | "confirmed"
  | "calculated"
  | "needs_confirmation";

export type InsightVisual =
  | "comparison_bars"
  | "number"
  | "status"
  | "composition_bar";

export type InsightCandidate = {
  id: string;
  type: InsightCandidateType;
  subject: string;
  primaryValue: number | null;
  secondaryValue: number | null;
  percentageValue: number | null;
  currentAmount: number | null;
  previousAmount: number | null;
  confidence: InsightConfidence;
  visual: InsightVisual;
  score: number;
  evidence: string[];
  metadata: Record<
    string,
    string | number | boolean | null
  >;
};
