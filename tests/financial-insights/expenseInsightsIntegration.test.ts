import test from "node:test";
import assert from "node:assert/strict";

import {
  runExpenseFinancialInsights,
} from "../../app/features/financial-insights/expenseInsightsIntegration";

import type {
  ExpenseFinancialInput,
} from "../../app/features/financial-insights/expenseAdapter";

const today =
  new Date(2026, 11, 2, 15, 30);

function expense(
  id: string,
  valor: number,
  categoria: string,
  data: string,
  subcategoria = ""
): ExpenseFinancialInput {
  return {
    id,
    valor,
    categoria,
    subcategoria,
    paymentMethod: null,
    clientRequestId: null,
    data,
    createdAt:
      `${data}T10:00:00.000Z`,
  };
}

test("integra Expense com comparacao financeira de ponta a ponta", () => {
  const result =
    runExpenseFinancialInsights({
      period: "monthPrev",
      today,
      expenses: [
        expense(
          "oct-energy",
          213.91,
          "Energia",
          "2026-10-10"
        ),
        expense(
          "oct-academy",
          407.9,
          "Academia",
          "2026-10-10"
        ),
        expense(
          "nov-energy",
          234.31,
          "Energia",
          "2026-11-10"
        ),
        expense(
          "nov-academy",
          316.2,
          "Academia",
          "2026-11-10"
        ),
      ],
    });

  assert.equal(
    result.currentSnapshot
      .realized.total,
    550.51
  );

  assert.equal(
    result.previousSnapshot
      ?.realized.total,
    621.81
  );

  assert.deepEqual(
    result.insights.map(
      (insight) =>
        insight.subject
    ),
    [
      "Academia",
      "Energia",
    ]
  );
});

test("integra despesas futuras como programadas", () => {
  const result =
    runExpenseFinancialInsights({
      period: "month",
      today,
      expenses: [
        expense(
          "future-1",
          598.25,
          "Transporte",
          "2026-12-10"
        ),
        expense(
          "future-2",
          105.2,
          "Alimentação",
          "2026-12-10"
        ),
        expense(
          "future-3",
          24.49,
          "Compras",
          "2026-12-10"
        ),
      ],
    });

  assert.equal(
    result.currentSnapshot
      .realized.total,
    0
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
});

test("preserva forma de pagamento e identificador de idempotencia", () => {
  const result =
    runExpenseFinancialInsights({
      period: "monthPrev",
      today,
      expenses: [
        {
          id: "expense-credit",
          valor: 100,
          categoria: "Compras",
          subcategoria:
            "Eletrônicos",
          paymentMethod: "credit",
          clientRequestId:
            "11111111-1111-4111-8111-111111111111",
          data: "2026-11-10",
          createdAt:
            "2026-11-02T10:00:00.000Z",
        },
      ],
    });

  assert.equal(
    result.currentSnapshot
      .realized
      .byPaymentMethod[0]
      .name,
    "Crédito"
  );

  assert.equal(
    result.currentSnapshot
      .quality.acceptedRecords,
    1
  );
});

test("mesma entrada Expense produz exatamente o mesmo resultado", () => {
  const params = {
    period:
      "monthPrev" as const,
    today,
    expenses: [
      expense(
        "oct-energy",
        213.91,
        "Energia",
        "2026-10-10"
      ),
      expense(
        "nov-energy",
        234.31,
        "Energia",
        "2026-11-10"
      ),
    ],
  };

  const first =
    runExpenseFinancialInsights(
      params
    );

  const second =
    runExpenseFinancialInsights(
      params
    );

  assert.deepEqual(
    first,
    second
  );
});
