import test from "node:test";
import assert from "node:assert/strict";

import {
  runFinancialInsights,
} from "../../app/features/financial-insights/financialInsightsEngine";

import type {
  FinancialRecord,
} from "../../app/features/financial-insights/financialRecord";

const today =
  new Date(2026, 11, 2, 15, 30);

function record(
  id: string,
  amount: number,
  category: string,
  financialDate: string,
  subcategory = ""
): FinancialRecord {
  return {
    id,
    amount,
    category,
    subcategory,
    paymentMethod: null,
    financialDate,
    createdAt: null,
    clientRequestId: null,
  };
}

test("orquestra comparacao mensal de academia energia e cursos", () => {
  const result =
    runFinancialInsights({
      period: "monthPrev",
      today,
      records: [
        record(
          "oct-energy",
          213.91,
          "Energia",
          "2026-10-10"
        ),
        record(
          "oct-academy",
          407.9,
          "Academia",
          "2026-10-10"
        ),
        record(
          "oct-courses",
          25.9,
          "Cursos",
          "2026-10-10"
        ),
        record(
          "nov-energy",
          234.31,
          "Energia",
          "2026-11-10"
        ),
        record(
          "nov-academy",
          316.2,
          "Academia",
          "2026-11-10"
        ),
        record(
          "nov-courses",
          25.9,
          "Cursos",
          "2026-11-10"
        ),
      ],
    });

  assert.equal(
    result.period.current.label,
    "novembro de 2026"
  );

  assert.equal(
    result.period.previous?.label,
    "outubro de 2026"
  );

  assert.equal(
    result.currentSnapshot
      .realized.total,
    576.41
  );

  assert.equal(
    result.previousSnapshot
      ?.realized.total,
    647.71
  );

  assert.deepEqual(
    result.insights.map(
      (insight) =>
        insight.subject
    ),
    [
      "Academia",
      "Energia",
      "Cursos",
    ]
  );
});

test("orquestra programados de dezembro sem chamar de realizado", () => {
  const result =
    runFinancialInsights({
      period: "month",
      today,
      records: [
        record(
          "1",
          51.08,
          "Alimentação",
          "2026-12-10",
          "Supermercado"
        ),
        record(
          "2",
          168.53,
          "Transporte",
          "2026-12-10",
          "Etanol"
        ),
        record(
          "3",
          54.12,
          "Alimentação",
          "2026-12-10",
          "Supermercado"
        ),
        record(
          "4",
          247.41,
          "Transporte",
          "2026-12-10",
          "Gasolina"
        ),
        record(
          "5",
          182.31,
          "Transporte",
          "2026-12-10",
          "Etanol"
        ),
        record(
          "6",
          24.49,
          "Compras",
          "2026-12-10",
          "Beleza"
        ),
      ],
    });

  assert.equal(
    result.currentSnapshot
      .realized.total,
    0
  );

  assert.equal(
    result.period.current.endDate,
    "2026-12-02"
  );

  assert.equal(
    result.currentSnapshot
      .period.endDate,
    "2026-12-31"
  );

  assert.equal(
    result.currentSnapshot
      .scheduled.total,
    727.94
  );

  assert.equal(
    result.currentSnapshot
      .projectedTotal,
    727.94
  );

  assert.equal(
    result.insights[0].type,
    "scheduled_concentration"
  );

  assert.match(
    result.insights[0]
      .explanation,
    /não representam gastos já realizados/
  );

  assert.match(
    result.insights[0]
      .disclaimer ?? "",
    /pagamento da fatura/
  );
});

test("periodo personalizado nao cria comparacao automatica", () => {
  const result =
    runFinancialInsights({
      period: "custom",
      today,
      customStartDate:
        "2026-08-07",
      customEndDate:
        "2026-09-23",
      records: [
        record(
          "custom-1",
          100,
          "Outros",
          "2026-08-10"
        ),
      ],
    });

  assert.equal(
    result.previousSnapshot,
    null
  );

  assert.equal(
    result.comparison
      .comparable,
    false
  );

  assert.match(
    result.comparison
      .unavailableReason ?? "",
    /não possui comparação automática/
  );
});

test("limite de insights e respeitado de ponta a ponta", () => {
  const result =
    runFinancialInsights({
      period: "monthPrev",
      today,
      insightLimit: 2,
      records: [
        record(
          "oct-energy",
          213.91,
          "Energia",
          "2026-10-10"
        ),
        record(
          "oct-academy",
          407.9,
          "Academia",
          "2026-10-10"
        ),
        record(
          "nov-energy",
          234.31,
          "Energia",
          "2026-11-10"
        ),
        record(
          "nov-academy",
          316.2,
          "Academia",
          "2026-11-10"
        ),
      ],
    });

  assert.equal(
    result.rankedCandidates
      .length,
    2
  );

  assert.equal(
    result.insights.length,
    2
  );
});

test("mesmos dados produzem exatamente o mesmo resultado", () => {
  const params = {
    period:
      "monthPrev" as const,
    today,
    records: [
      record(
        "oct-energy",
        213.91,
        "Energia",
        "2026-10-10"
      ),
      record(
        "nov-energy",
        234.31,
        "Energia",
        "2026-11-10"
      ),
    ],
  };

  const first =
    runFinancialInsights(params);

  const second =
    runFinancialInsights(params);

  assert.deepEqual(
    first,
    second
  );
});

test("este mes compara meses completos no modo all records", () => {
 const result =
 runFinancialInsights({
 period: "month",
 today,
 records: [
 record(
 "nov-education",
 1500,
 "Educação",
 "2026-11-15"
 ),
 record(
 "dec-education",
 4178.48,
 "Educação",
 "2026-12-15"
 ),
 ],
 });

 assert.equal(
 result.currentSnapshot.period.endDate,
 "2026-12-31"
 );

 assert.equal(
 result.previousSnapshot?.period.endDate,
 "2026-11-30"
 );

 assert.equal(
 result.comparison.allRecords?.currentTotal,
 4178.48
 );

 assert.equal(
 result.previousSnapshot?.period.label,
 "novembro de 2026"
 );

 assert.equal(
 result.comparison.allRecords?.previousTotal,
 1500
 );

 assert.equal(
 result.insights[0]?.subject,
 "Educação"
 );
});

test("esta semana compara semanas completas", () => {
 const result = runFinancialInsights({
 period: "week",
 today,
 records: [
 record("nov", 850, "Transporte", "2026-11-28"),
 record("dec", 1200, "Transporte", "2026-12-05"),
 ],
 });

 assert.equal(
 result.currentSnapshot.period.endDate,
 "2026-12-06"
 );
 assert.equal(
 result.previousSnapshot?.period.endDate,
 "2026-11-29"
 );
 assert.equal(
 result.comparison.allRecords?.currentTotal,
 1200
 );
 assert.equal(
 result.comparison.allRecords?.previousTotal,
 850
 );
});

test("este ano compara anos completos", () => {
 const result = runFinancialInsights({
 period: "year",
 today,
 records: [
 record("2025", 1500, "Educação", "2025-12-15"),
 record("2026", 2500, "Educação", "2026-12-15"),
 ],
 });

 assert.equal(
 result.currentSnapshot.period.endDate,
 "2026-12-31"
 );
 assert.equal(
 result.previousSnapshot?.period.endDate,
 "2025-12-31"
 );
 assert.equal(
 result.comparison.allRecords?.currentTotal,
 2500
 );
 assert.equal(
 result.comparison.allRecords?.previousTotal,
 1500
 );
 assert.equal(
 result.previousSnapshot?.period.label,
 "2025"
 );
});
