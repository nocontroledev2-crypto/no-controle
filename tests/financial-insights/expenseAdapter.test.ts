import test from "node:test";
import assert from "node:assert/strict";

import {
  expenseToFinancialRecord,
  expensesToFinancialRecords,
} from "../../app/features/financial-insights/expenseAdapter";

test("converte Expense completo para FinancialRecord", () => {
  const result =
    expenseToFinancialRecord({
      id: "expense-1",
      valor: 234.31,
      categoria: "Contas da Casa",
      subcategoria: "Energia",
      paymentMethod: "pix",
      clientRequestId:
        "11111111-1111-4111-8111-111111111111",
      data: "2026-11-10",
      createdAt:
        "2026-11-10T12:30:00.000Z",
    });

  assert.deepEqual(result, {
    id: "expense-1",
    amount: 234.31,
    category: "Contas da Casa",
    subcategory: "Energia",
    paymentMethod: "pix",
    financialDate: "2026-11-10",
    createdAt:
      "2026-11-10T12:30:00.000Z",
    clientRequestId:
      "11111111-1111-4111-8111-111111111111",
  });
});

test("normaliza opcionais ausentes sem inventar categoria", () => {
  const result =
    expenseToFinancialRecord({
      id: "expense-2",
      valor: 25.9,
      categoria: "Educação",
      data: "2026-11-15",
      createdAt:
        "2026-11-15T10:00:00.000Z",
    });

  assert.equal(
    result.category,
    "Educação"
  );

  assert.equal(
    result.subcategory,
    undefined
  );

  assert.equal(
    result.paymentMethod,
    null
  );

  assert.equal(
    result.clientRequestId,
    null
  );
});

test("preserva data financeira separada do momento de criacao", () => {
  const result =
    expenseToFinancialRecord({
      id: "future-1",
      valor: 100,
      categoria: "Moradia",
      data: "2026-12-10",
      createdAt:
        "2026-12-02T08:30:00.000Z",
    });

  assert.equal(
    result.financialDate,
    "2026-12-10"
  );

  assert.equal(
    result.createdAt,
    "2026-12-02T08:30:00.000Z"
  );

  assert.notEqual(
    result.financialDate,
    result.createdAt
  );
});

test("converte lista preservando ordem", () => {
  const result =
    expensesToFinancialRecords([
      {
        id: "first",
        valor: 10,
        categoria: "Outros",
        data: "2026-11-01",
        createdAt:
          "2026-11-01T10:00:00.000Z",
      },
      {
        id: "second",
        valor: 20,
        categoria: "Saúde",
        data: "2026-11-02",
        createdAt:
          "2026-11-02T10:00:00.000Z",
      },
    ]);

  assert.deepEqual(
    result.map(
      (item) => item.id
    ),
    [
      "first",
      "second",
    ]
  );
});

test("adaptador nao altera valor invalido para o Snapshot contabilizar", () => {
  const result =
    expenseToFinancialRecord({
      id: "invalid-value",
      valor: 0,
      categoria: "Outros",
      data: "2026-11-01",
      createdAt:
        "2026-11-01T10:00:00.000Z",
    });

  assert.equal(
    result.amount,
    0
  );
});
