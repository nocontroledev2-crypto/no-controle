import type {
  InsightCandidate,
  InsightCandidateType,
} from "./insightCandidate";

export type RankInsightCandidatesOptions = {
  limit?: number;
  maximumPerType?: number;
  maximumMissingComparisonBase?: number;
};

const DEFAULT_LIMIT = 4;
const DEFAULT_MAXIMUM_PER_TYPE = 2;
const DEFAULT_MAXIMUM_MISSING_BASE = 1;

function compareCandidates(
  a: InsightCandidate,
  b: InsightCandidate
): number {
  if (b.score !== a.score) {
    return b.score - a.score;
  }

  const primaryA =
    Math.abs(a.primaryValue ?? 0);

  const primaryB =
    Math.abs(b.primaryValue ?? 0);

  if (primaryB !== primaryA) {
    return primaryB - primaryA;
  }

  const subjectComparison =
    a.subject.localeCompare(
      b.subject,
      "pt-BR"
    );

  if (subjectComparison !== 0) {
    return subjectComparison;
  }

  return a.id.localeCompare(
    b.id,
    "pt-BR"
  );
}

function validateIntegerOption(
  value: number,
  label: string
) {
  if (
    !Number.isInteger(value) ||
    value < 0
  ) {
    throw new Error(
      `${label} deve ser um inteiro não negativo.`
    );
  }
}

function deduplicateCandidates(
  candidates: InsightCandidate[]
): InsightCandidate[] {
  const bestById =
    new Map<string, InsightCandidate>();

  for (const candidate of candidates) {
    const current =
      bestById.get(candidate.id);

    if (
      !current ||
      compareCandidates(
        candidate,
        current
      ) < 0
    ) {
      bestById.set(
        candidate.id,
        candidate
      );
    }
  }

  return Array.from(
    bestById.values()
  );
}

function moveMissingBaseFromFirst(
  candidates: InsightCandidate[]
): InsightCandidate[] {
  if (
    candidates.length < 2 ||
    candidates[0].type !==
      "missing_comparison_base"
  ) {
    return candidates;
  }

  const firstFinancialIndex =
    candidates.findIndex(
      (candidate) =>
        candidate.type !==
        "missing_comparison_base"
    );

  if (firstFinancialIndex <= 0) {
    return candidates;
  }

  const reordered =
    [...candidates];

  const [financialCandidate] =
    reordered.splice(
      firstFinancialIndex,
      1
    );

  reordered.unshift(
    financialCandidate
  );

  return reordered;
}

export function rankInsightCandidates(
  candidates: InsightCandidate[],
  options:
    RankInsightCandidatesOptions = {}
): InsightCandidate[] {
  const limit =
    options.limit ??
    DEFAULT_LIMIT;

  const maximumPerType =
    options.maximumPerType ??
    DEFAULT_MAXIMUM_PER_TYPE;

  const maximumMissingComparisonBase =
    options
      .maximumMissingComparisonBase ??
    DEFAULT_MAXIMUM_MISSING_BASE;

  validateIntegerOption(
    limit,
    "limit"
  );

  validateIntegerOption(
    maximumPerType,
    "maximumPerType"
  );

  validateIntegerOption(
    maximumMissingComparisonBase,
    "maximumMissingComparisonBase"
  );

  if (limit === 0) {
    return [];
  }

  const sorted =
    deduplicateCandidates(
      candidates
    ).sort(compareCandidates);

  const selected:
    InsightCandidate[] = [];

  const countByType =
    new Map<
      InsightCandidateType,
      number
    >();

  let missingBaseCount = 0;

  for (const candidate of sorted) {
    if (
      selected.length >= limit
    ) {
      break;
    }

    const typeCount =
      countByType.get(
        candidate.type
      ) ?? 0;

    if (
      typeCount >= maximumPerType
    ) {
      continue;
    }

    if (
      candidate.type ===
        "missing_comparison_base" &&
      missingBaseCount >=
        maximumMissingComparisonBase
    ) {
      continue;
    }

    selected.push(candidate);

    countByType.set(
      candidate.type,
      typeCount + 1
    );

    if (
      candidate.type ===
      "missing_comparison_base"
    ) {
      missingBaseCount += 1;
    }
  }

  return moveMissingBaseFromFirst(
    selected
  );
}
