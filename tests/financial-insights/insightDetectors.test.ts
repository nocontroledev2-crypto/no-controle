import test from "node:test";
import assert from "node:assert/strict";

import {
  detectComparisonCandidates,
  detectSnapshotCandidates,
} from "../../app/features/financial-insights/insightDetectors";

import type {
  FinancialComparison,
  FinancialComparisonSection,
  FinancialDateRange,
  FinancialGroup,
  FinancialGroupChange,
  FinancialSnapshot,
  FinancialSnapshotSection,
} from "../../app/features/financial-insights/types";

const currentPeriod:
  FinancialDateRange = {
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    label: "novembro de 2026",
    complete: true,
  };

const previousPeriod:
  FinancialDateRange = {
    startDate: "2026-10-01",
    endDate: "2026-10-31",
    label: "outubro de 2026",
    complete: true,
  };

function change(
  partial:
    Partial<FinancialGroupChange> &
    Pick<
      FinancialGroupChange,
      "name" |
      "currentAmount" |
      "previousAmount" |
      "amountDelta" |
      "direction"
    >
): FinancialGroupChange {
  return {
    percentageDelta: null,
    currentShare: 0,
    previousShare: 0,
    shareDelta: 0,
    presence: "both",
    comparable: true,
    ...partial,
  };
}

function comparisonSection(
  groups:
    FinancialGroupChange[]
): FinancialComparisonSection {
  const increases =
    groups.filter(
      (item) =>
        item.amountDelta > 0 &&
        item.comparable
    );

  const decreases =
    groups.filter(
      (item) =>
        item.amountDelta < 0 &&
        item.comparable
    );

  const unchanged =
    groups.filter(
      (item) =>
        item.amountDelta === 0 &&
        item.comparable
    );

  return {
    currentTotal: 0,
    previousTotal: 0,
    totalChange: {
      current: 0,
      previous: 0,
      amountDelta: 0,
      percentageDelta: 0,
      direction: "unchanged",
    },
    groups,
    largestIncrease:
      increases.sort(
        (a, b) =>
          b.amountDelta -
          a.amountDelta
      )[0] ?? null,
    largestDecrease:
      decreases.sort(
        (a, b) =>
          a.amountDelta -
          b.amountDelta
      )[0] ?? null,
    unchanged,
  };
}

function comparison(
 allRecordGroups:
 FinancialGroupChange[],
 realizedGroups:
 FinancialGroupChange[] =
 allRecordGroups
): FinancialComparison {
 return {
 currentPeriod,
 previousPeriod,
 comparable: true,
 allRecords:
 comparisonSection(allRecordGroups),
 realized:
 comparisonSection(realizedGroups),
 scheduled:
 comparisonSection([]),
 };
}

function group(
  name: string,
  amount: number,
  share: number,
  records: number
): FinancialGroup {
  return {
    name,
    amount,
    share,
    records,
  };
}

function section(
  total: number,
  records: number,
  activeDates: number,
  groups: FinancialGroup[]
): FinancialSnapshotSection {
  return {
    total,
    records,
    activeDates,
    byCategory: groups,
    bySubcategory: [],
    byPaymentMethod: [],
  };
}

function snapshot(
  scheduled:
    FinancialSnapshotSection
): FinancialSnapshot {
  return {
    period: {
      startDate: "2026-12-01",
      endDate: "2026-12-31",
      label: "dezembro de 2026",
      complete: false,
    },
 allRecords: scheduled,
    realized:
      section(0, 0, 0, []),
    scheduled,
    projectedTotal:
      scheduled.total,
    quality: {
      inputRecords:
        scheduled.records,
      acceptedRecords:
        scheduled.records,
      outsidePeriodRecords: 0,
      invalidDateRecords: 0,
      invalidAmountRecords: 0,
      normalizedCategoryRecords: 0,
      normalizedSubcategoryRecords: 0,
    },
  };
}

test("gera candidatos de energia e academia", () => {
  const result =
    detectComparisonCandidates({
      comparison:
        comparison([
          change({
            name: "Energia",
            currentAmount: 234.31,
            previousAmount: 213.91,
            amountDelta: 20.4,
            percentageDelta: 9.5,
            direction: "increase",
          }),
          change({
            name: "Academia",
            currentAmount: 316.2,
            previousAmount: 407.9,
            amountDelta: -91.7,
            percentageDelta: -22.5,
            direction: "decrease",
          }),
        ]),
    });

  assert.equal(
    result.length,
    2
  );

  assert.equal(
    result[0].type,
    "largest_decrease"
  );

  assert.equal(
    result[0].subject,
    "Academia"
  );

  assert.equal(
    result[1].type,
    "largest_increase"
  );

  assert.equal(
    result[1].subject,
    "Energia"
  );
});

test("gera candidato para valor mantido", () => {
  const result =
    detectComparisonCandidates({
      comparison:
        comparison([
          change({
            name: "Cursos",
            currentAmount: 25.9,
            previousAmount: 25.9,
            amountDelta: 0,
            percentageDelta: 0,
            direction: "unchanged",
          }),
        ]),
    });

  assert.equal(
    result.length,
    1
  );

  assert.equal(
    result[0].type,
    "unchanged_value"
  );

  assert.equal(
    result[0].primaryValue,
    25.9
  );
});

test("ausencia gera candidato de confirmacao sem percentual", () => {
  const result =
    detectComparisonCandidates({
      comparison:
        comparison([
          change({
            name: "Água",
            currentAmount: 104.2,
            previousAmount: 0,
            amountDelta: 104.2,
            percentageDelta: null,
            direction: "increase",
            presence:
              "current_only",
            comparable: false,
          }),
        ]),
    });

  assert.equal(
    result.length,
    1
  );

  assert.equal(
    result[0].type,
    "missing_comparison_base"
  );

  assert.equal(
    result[0].confidence,
    "needs_confirmation"
  );

  assert.equal(
    result[0].percentageValue,
    null
  );
});

test("ignora mudanca pequena sem relevancia", () => {
  const result =
    detectComparisonCandidates({
      comparison:
        comparison([
          change({
            name: "Padaria",
            currentAmount: 20.01,
            previousAmount: 20,
            amountDelta: 0.01,
            percentageDelta: 0.1,
            direction: "increase",
          }),
        ]),
    });

  assert.equal(
    result.length,
    0
  );
});

test("detecta programados concentrados em uma data", () => {
  const result =
    detectSnapshotCandidates({
      snapshot:
        snapshot(
          section(
            727.94,
            6,
            1,
            [
              group(
                "Transporte",
                598.25,
                82.2,
                3
              ),
              group(
                "Alimentação",
                105.2,
                14.5,
                2
              ),
              group(
                "Compras",
                24.49,
                3.4,
                1
              ),
            ]
          )
        ),
    });

  assert.equal(
    result[0].type,
    "scheduled_concentration"
  );

  assert.equal(
    result[0].primaryValue,
    727.94
  );

  assert.equal(
    result[0].secondaryValue,
    6
  );
});

test("detecta categoria dominante entre programados", () => {
  const result =
    detectSnapshotCandidates({
      snapshot:
        snapshot(
          section(
            727.94,
            6,
            1,
            [
              group(
                "Transporte",
                598.25,
                82.2,
                3
              ),
              group(
                "Alimentação",
                105.2,
                14.5,
                2
              ),
            ]
          )
        ),
    });

  const candidate =
    result.find(
      (item) =>
        item.type ===
        "scheduled_category_dominance"
    );

  assert.equal(
    candidate?.subject,
    "Transporte"
  );

  assert.equal(
    candidate?.primaryValue,
    598.25
  );

  assert.equal(
    candidate?.percentageValue,
    82.2
  );
});

test("comparacao indisponivel nao gera falsos candidatos", () => {
  const unavailable:
    FinancialComparison = {
      currentPeriod,
      previousPeriod: null,
      comparable: false,
      unavailableReason:
        "Sem comparação automática.",
 allRecords: null,
      realized: null,
      scheduled: null,
    };

  const result =
    detectComparisonCandidates({
      comparison: unavailable,
    });

  assert.deepEqual(
    result,
    []
  );
});

test("seleciona all records por padrao e preserva ate hoje", () => {
 const allRecordsGroups = [
 change({
 name: "Educação",
 currentAmount: 4178.48,
 previousAmount: 1500,
 amountDelta: 2678.48,
 percentageDelta: 178.6,
 direction: "increase",
 }),
 ];

 const realizedGroups = [
 change({
 name: "Financeiro",
 currentAmount: 3.49,
 previousAmount: 11.9,
 amountDelta: -18.41,
 percentageDelta: -70.7,
 direction: "decrease",
 }),
 ];

 const financialComparison =
 comparison(
 allRecordsGroups,
 realizedGroups
 );

 const defaultResult =
 detectComparisonCandidates({
 comparison:
 financialComparison,
 });

 const allRecordsResult =
 detectComparisonCandidates({
 comparison:
 financialComparison,
 dataMode: "all_records",
 });

 const toDateResult =
 detectComparisonCandidates({
 comparison:
 financialComparison,
 dataMode: "to_date",
 });

 assert.equal(
 defaultResult[0]?.subject,
 "Educação"
 );

 assert.equal(
 allRecordsResult[0]?.subject,
 "Educação"
 );

 assert.equal(
 toDateResult[0]?.subject,
 "Financeiro"
 );

 assert.equal(
 defaultResult[0]?.type,
 "largest_increase"
 );

 assert.equal(
 toDateResult[0]?.type,
 "largest_decrease"
 );
});
