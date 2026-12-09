import {
  calculateFinancialChange,
} from "./financialChange";

import {
  roundCurrency,
  roundPercentage,
} from "./moneyMath";

import type {
  FinancialGroup,
  FinancialGroupChange,
  FinancialGroupPresence,
  FinancialSnapshot,
  FinancialComparison,
  FinancialComparisonSection,
} from "./types";

type CompareFinancialSnapshotsParams = {
  current: FinancialSnapshot;
  previous: FinancialSnapshot | null;
};

function groupMap(
  groups: FinancialGroup[]
): Map<string, FinancialGroup> {
  return new Map(
    groups.map((group) => [
      group.name,
      group,
    ])
  );
}

function resolvePresence(
  current:
    FinancialGroup | undefined,
  previous:
    FinancialGroup | undefined
): FinancialGroupPresence {
  if (current && previous) {
    return "both";
  }

  if (current) {
    return "current_only";
  }

  return "previous_only";
}

function compareGroups(
  currentGroups: FinancialGroup[],
  previousGroups: FinancialGroup[]
): FinancialGroupChange[] {
  const currentMap =
    groupMap(currentGroups);

  const previousMap =
    groupMap(previousGroups);

  const names =
    new Set<string>([
      ...currentMap.keys(),
      ...previousMap.keys(),
    ]);

  return Array.from(names)
    .map((name) => {
      const current =
        currentMap.get(name);

      const previous =
        previousMap.get(name);

      const currentAmount =
        current?.amount ?? 0;

      const previousAmount =
        previous?.amount ?? 0;

      const change =
        calculateFinancialChange(
          currentAmount,
          previousAmount
        );

      const presence =
        resolvePresence(
          current,
          previous
        );

      return {
        name,
        currentAmount:
          change.current,
        previousAmount:
          change.previous,
        amountDelta:
          change.amountDelta,
        percentageDelta:
          presence === "both"
            ? change.percentageDelta
            : null,
        direction:
          change.direction,
        currentShare:
          current?.share ?? 0,
        previousShare:
          previous?.share ?? 0,
        shareDelta:
          roundPercentage(
            (current?.share ?? 0) -
            (previous?.share ?? 0)
          ),
        presence,
        comparable:
          presence === "both",
      };
    })
    .sort((a, b) => {
      const impactA =
        Math.abs(a.amountDelta);

      const impactB =
        Math.abs(b.amountDelta);

      if (impactB !== impactA) {
        return impactB - impactA;
      }

      return a.name.localeCompare(
        b.name,
        "pt-BR"
      );
    });
}

function buildSection(
  currentTotal: number,
  previousTotal: number,
  currentGroups: FinancialGroup[],
  previousGroups: FinancialGroup[]
): FinancialComparisonSection {
  const groups =
    compareGroups(
      currentGroups,
      previousGroups
    );

  const comparableGroups =
    groups.filter(
      (group) =>
        group.presence === "both"
    );

  const increases =
    comparableGroups
      .filter(
        (group) =>
          group.amountDelta > 0
      )
      .sort(
        (a, b) =>
          b.amountDelta -
          a.amountDelta
      );

  const decreases =
    comparableGroups
      .filter(
        (group) =>
          group.amountDelta < 0
      )
      .sort(
        (a, b) =>
          a.amountDelta -
          b.amountDelta
      );

  const unchanged =
    comparableGroups
      .filter(
        (group) =>
          group.amountDelta === 0
      )
      .sort(
        (a, b) =>
          b.currentAmount -
          a.currentAmount
      );

  return {
    currentTotal:
      roundCurrency(currentTotal),
    previousTotal:
      roundCurrency(previousTotal),
    totalChange:
      calculateFinancialChange(
        currentTotal,
        previousTotal
      ),
    groups,
    largestIncrease:
      increases[0] ?? null,
    largestDecrease:
      decreases[0] ?? null,
    unchanged,
  };
}

export function compareFinancialSnapshots({
  current,
  previous,
}: CompareFinancialSnapshotsParams):
  FinancialComparison {
  if (!previous) {
    return {
      currentPeriod:
        current.period,
      previousPeriod: null,
      comparable: false,
      unavailableReason:
        "O período selecionado não possui comparação automática.",
 allRecords: null,
      realized: null,
      scheduled: null,
    };
  }

  return {
    currentPeriod:
      current.period,
    previousPeriod:
      previous.period,
    comparable: true,
 allRecords: buildSection(
 current.allRecords.total,
 previous.allRecords.total,
 current.allRecords.byCategory,
 previous.allRecords.byCategory
 ),
    realized: buildSection(
      current.realized.total,
      previous.realized.total,
      current.realized.byCategory,
      previous.realized.byCategory
    ),
    scheduled: buildSection(
      current.scheduled.total,
      previous.scheduled.total,
      current.scheduled.byCategory,
      previous.scheduled.byCategory
    ),
  };
}
