import test from "node:test";
import assert from "node:assert/strict";

import {
  compareFinancialSnapshots,
} from "../../app/features/financial-insights/financialComparison";

import type {
  FinancialDateRange,
  FinancialGroup,
  FinancialSnapshot,
  FinancialSnapshotSection,
} from "../../app/features/financial-insights/types";

function range(
  label: string
): FinancialDateRange {
  return {
    startDate: "2026-01-01",
    endDate: "2026-01-31",
    label,
    complete: true,
  };
}

function group(
  name: string,
  amount: number,
  share: number
): FinancialGroup {
  return {
    name,
    amount,
    share,
    records: 1,
  };
}

function section(
  total: number,
  groups: FinancialGroup[]
): FinancialSnapshotSection {
  return {
    total,
    records:
      groups.reduce(
        (sum, item) =>
          sum + item.records,
        0
      ),
    activeDates:
      groups.length > 0
        ? 1
        : 0,
    byCategory: groups,
    bySubcategory: [],
    byPaymentMethod: [],
  };
}

function snapshot(
  label: string,
  realized:
    FinancialSnapshotSection,
  scheduled:
    FinancialSnapshotSection =
      section(0, [])
): FinancialSnapshot {
  return {
    period: range(label),
 allRecords:
 scheduled.total > 0
 ? scheduled
 : realized,
    realized,
    scheduled,
    projectedTotal:
      realized.total +
      scheduled.total,
    quality: {
      inputRecords:
        realized.records +
        scheduled.records,
      acceptedRecords:
        realized.records +
        scheduled.records,
      outsidePeriodRecords: 0,
      invalidDateRecords: 0,
      invalidAmountRecords: 0,
      normalizedCategoryRecords: 0,
      normalizedSubcategoryRecords: 0,
    },
  };
}

test("detecta maior aumento e maior reducao", () => {
  const current =
    snapshot(
      "novembro de 2026",
      section(
        576.41,
        [
          group(
            "Energia",
            234.31,
            40.6
          ),
          group(
            "Academia",
            316.2,
            54.9
          ),
          group(
            "Cursos",
            25.9,
            4.5
          ),
        ]
      )
    );

  const previous =
    snapshot(
      "outubro de 2026",
      section(
        647.71,
        [
          group(
            "Energia",
            213.91,
            33
          ),
          group(
            "Academia",
            407.9,
            63
          ),
          group(
            "Cursos",
            25.9,
            4
          ),
        ]
      )
    );

  const result =
    compareFinancialSnapshots({
      current,
      previous,
    });

  assert.equal(
    result.comparable,
    true
  );

  assert.equal(
    result.realized
      ?.largestIncrease?.name,
    "Energia"
  );

  assert.equal(
    result.realized
      ?.largestIncrease
      ?.amountDelta,
    20.4
  );

  assert.equal(
    result.realized
      ?.largestIncrease
      ?.percentageDelta,
    9.5
  );

  assert.equal(
    result.realized
      ?.largestDecrease?.name,
    "Academia"
  );

  assert.equal(
    result.realized
      ?.largestDecrease
      ?.amountDelta,
    -91.7
  );

  assert.equal(
    result.realized
      ?.largestDecrease
      ?.percentageDelta,
    -22.5
  );
});

test("identifica valor que permaneceu igual", () => {
  const current =
    snapshot(
      "novembro",
      section(
        25.9,
        [
          group(
            "Cursos",
            25.9,
            100
          ),
        ]
      )
    );

  const previous =
    snapshot(
      "outubro",
      section(
        25.9,
        [
          group(
            "Cursos",
            25.9,
            100
          ),
        ]
      )
    );

  const result =
    compareFinancialSnapshots({
      current,
      previous,
    });

  assert.equal(
    result.realized
      ?.unchanged.length,
    1
  );

  assert.equal(
    result.realized
      ?.unchanged[0].name,
    "Cursos"
  );

  assert.equal(
    result.realized
      ?.unchanged[0]
      .amountDelta,
    0
  );
});

test("ausencia em um periodo nao vira percentual artificial", () => {
  const current =
    snapshot(
      "novembro",
      section(
        104.2,
        [
          group(
            "Água",
            104.2,
            100
          ),
        ]
      )
    );

  const previous =
    snapshot(
      "outubro",
      section(0, [])
    );

  const result =
    compareFinancialSnapshots({
      current,
      previous,
    });

  const water =
    result.realized?.groups.find(
      (item) =>
        item.name === "Água"
    );

  assert.equal(
    water?.presence,
    "current_only"
  );

  assert.equal(
    water?.comparable,
    false
  );

  assert.equal(
    water?.percentageDelta,
    null
  );

  assert.equal(
    result.realized
      ?.largestIncrease,
    null
  );
});

test("separa valor e mudanca de participacao", () => {
  const current =
    snapshot(
      "novembro",
      section(
        2000,
        [
          group(
            "Academia",
            400,
            20
          ),
          group(
            "Outros",
            1600,
            80
          ),
        ]
      )
    );

  const previous =
    snapshot(
      "outubro",
      section(
        1000,
        [
          group(
            "Academia",
            400,
            40
          ),
          group(
            "Outros",
            600,
            60
          ),
        ]
      )
    );

  const result =
    compareFinancialSnapshots({
      current,
      previous,
    });

  const academy =
    result.realized?.groups.find(
      (item) =>
        item.name === "Academia"
    );

  assert.equal(
    academy?.amountDelta,
    0
  );

  assert.equal(
    academy?.percentageDelta,
    0
  );

  assert.equal(
    academy?.shareDelta,
    -20
  );

  assert.equal(
    academy?.direction,
    "unchanged"
  );
});

test("compara programados de forma separada", () => {
  const current =
    snapshot(
      "dezembro",
      section(0, []),
      section(
        727.94,
        [
          group(
            "Transporte",
            598.25,
            82.2
          ),
          group(
            "Alimentação",
            105.2,
            14.5
          ),
          group(
            "Compras",
            24.49,
            3.4
          ),
        ]
      )
    );

  const previous =
    snapshot(
      "novembro",
      section(1000, []),
      section(0, [])
    );

  const result =
    compareFinancialSnapshots({
      current,
      previous,
    });

  assert.equal(
    result.realized
      ?.currentTotal,
    0
  );

  assert.equal(
    result.realized
      ?.previousTotal,
    1000
  );

  assert.equal(
    result.scheduled
      ?.currentTotal,
    727.94
  );

  const transport =
    result.scheduled
      ?.groups.find(
        (item) =>
          item.name ===
          "Transporte"
      );

  assert.equal(
    transport?.presence,
    "current_only"
  );

  assert.equal(
    transport?.comparable,
    false
  );
 const allTransport =
 result.allRecords?.groups.find(
 (item) => item.name === "Transporte"
 );

 assert.equal(
 result.allRecords?.currentTotal,
 727.94
 );

 assert.equal(
 result.allRecords?.previousTotal,
 1000
 );

 assert.equal(
 allTransport?.presence,
 "current_only"
 );

 assert.equal(
 allTransport?.currentAmount,
 598.25
 );
});

test("personalizado retorna motivo explicito", () => {
  const current =
    snapshot(
      "07/08 a 23/09",
      section(100, [])
    );

  const result =
    compareFinancialSnapshots({
      current,
      previous: null,
    });

  assert.equal(
    result.comparable,
    false
  );

  assert.equal(
    result.previousPeriod,
    null
  );

  assert.match(
    result.unavailableReason ?? "",
    /não possui comparação automática/
  );

  assert.equal(
    result.realized,
    null
  );
});
