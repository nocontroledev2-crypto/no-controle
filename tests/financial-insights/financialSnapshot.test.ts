import test from "node:test";
import assert from "node:assert/strict";

import {
  buildFinancialSnapshot,
} from "../../app/features/financial-insights/financialSnapshot";

import type {
  FinancialRecord,
} from "../../app/features/financial-insights/financialRecord";

import type {
  FinancialDateRange,
} from "../../app/features/financial-insights/types";

const period: FinancialDateRange = {
  startDate: "2026-12-01",
  endDate: "2026-12-31",
  label: "dezembro de 2026",
  complete: false,
};

const today =
  new Date(2026, 11, 2, 15, 30);

function record(
  partial:
    Partial<FinancialRecord> &
    Pick<
      FinancialRecord,
      "id" |
      "amount" |
      "category" |
      "financialDate"
    >
): FinancialRecord {
  return {
    subcategory: "",
    paymentMethod: null,
    createdAt: null,
    clientRequestId: null,
    ...partial,
  };
}

test("separa realizado e programado", () => {
  const snapshot =
    buildFinancialSnapshot({
      period,
      today,
      records: [
        record({
          id: "realized-1",
          amount: 100,
          category: "Alimentação",
          subcategory:
            "Supermercado",
          paymentMethod: "pix",
          financialDate:
            "2026-12-01",
        }),
        record({
          id: "scheduled-1",
          amount: 50,
          category: "Transporte",
          subcategory: "Etanol",
          paymentMethod: "credit",
          financialDate:
            "2026-12-10",
        }),
      ],
    });

  assert.equal(
    snapshot.realized.total,
    100
  );

  assert.equal(
    snapshot.scheduled.total,
    50
  );

  assert.equal(
    snapshot.projectedTotal,
    150
  );

  assert.equal(
    snapshot.realized.records,
    1
  );

  assert.equal(
    snapshot.scheduled.records,
    1
  );
 assert.equal(
 snapshot.allRecords.total,
 150
 );
 assert.equal(
 snapshot.allRecords.records,
 2
 );
 assert.equal(
 snapshot.allRecords.byCategory.find((item) => item.name === "Alimentação")?.amount,
 100
 );
 assert.equal(
 snapshot.allRecords.byCategory.find((item) => item.name === "Transporte")?.amount,
 50
 );
});

test("reproduz os R$ 727,94 programados de dezembro", () => {
  const snapshot =
    buildFinancialSnapshot({
      period,
      today,
      records: [
        record({
          id: "1",
          amount: 51.08,
          category: "Alimentação",
          subcategory:
            "Supermercado",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "2",
          amount: 168.53,
          category: "Transporte",
          subcategory: "Etanol",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "3",
          amount: 54.12,
          category: "Alimentação",
          subcategory:
            "Supermercado",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "4",
          amount: 247.41,
          category: "Transporte",
          subcategory: "Gasolina",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "5",
          amount: 182.31,
          category: "Transporte",
          subcategory: "Etanol",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "6",
          amount: 24.49,
          category: "Compras",
          subcategory: "Beleza",
          financialDate:
            "2026-12-10",
        }),
      ],
    });

  assert.equal(
    snapshot.realized.total,
    0
  );

  assert.equal(
    snapshot.scheduled.total,
    727.94
  );

  assert.equal(
    snapshot.projectedTotal,
    727.94
  );

  assert.equal(
    snapshot.scheduled.records,
    6
  );

  assert.equal(
    snapshot.scheduled.activeDates,
    1
  );
});

test("agrupa categorias programadas com participacao", () => {
  const snapshot =
    buildFinancialSnapshot({
      period,
      today,
      records: [
        record({
          id: "1",
          amount: 168.53,
          category: "Transporte",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "2",
          amount: 247.41,
          category: "Transporte",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "3",
          amount: 182.31,
          category: "Transporte",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "4",
          amount: 105.2,
          category: "Alimentação",
          financialDate:
            "2026-12-10",
        }),
        record({
          id: "5",
          amount: 24.49,
          category: "Compras",
          financialDate:
            "2026-12-10",
        }),
      ],
    });

  assert.deepEqual(
    snapshot.scheduled.byCategory,
    [
      {
        name: "Transporte",
        amount: 598.25,
        records: 3,
        share: 82.2,
      },
      {
        name: "Alimentação",
        amount: 105.2,
        records: 1,
        share: 14.5,
      },
      {
        name: "Compras",
        amount: 24.49,
        records: 1,
        share: 3.4,
      },
    ]
  );
});

test("separa formas de pagamento", () => {
  const snapshot =
    buildFinancialSnapshot({
      period,
      today,
      records: [
        record({
          id: "1",
          amount: 100,
          category: "Compras",
          paymentMethod: "credit",
          financialDate:
            "2026-12-01",
        }),
        record({
          id: "2",
          amount: 50,
          category: "Alimentação",
          paymentMethod: "pix",
          financialDate:
            "2026-12-01",
        }),
        record({
          id: "3",
          amount: 25,
          category: "Saúde",
          paymentMethod: null,
          financialDate:
            "2026-12-02",
        }),
      ],
    });

  assert.deepEqual(
    snapshot.realized.byPaymentMethod,
    [
      {
        name: "Crédito",
        amount: 100,
        records: 1,
        share: 57.1,
      },
      {
        name: "Pix",
        amount: 50,
        records: 1,
        share: 28.6,
      },
      {
        name: "Não informado",
        amount: 25,
        records: 1,
        share: 14.3,
      },
    ]
  );
});

test("normaliza categoria e subcategoria vazias", () => {
  const snapshot =
    buildFinancialSnapshot({
      period,
      today,
      records: [
        record({
          id: "1",
          amount: 20,
          category: " ",
          subcategory: "",
          financialDate:
            "2026-12-01",
        }),
      ],
    });

  assert.equal(
    snapshot.realized
      .byCategory[0].name,
    "Outros"
  );

  assert.equal(
    snapshot.realized
      .bySubcategory[0].name,
    "Outros / Sem detalhe"
  );

  assert.equal(
    snapshot.quality
      .normalizedCategoryRecords,
    1
  );

  assert.equal(
    snapshot.quality
      .normalizedSubcategoryRecords,
    1
  );
});

test("rejeita data e valor invalidos sem quebrar a analise", () => {
  const snapshot =
    buildFinancialSnapshot({
      period,
      today,
      records: [
        record({
          id: "bad-date",
          amount: 10,
          category: "Outros",
          financialDate:
            "2026-02-31",
        }),
        record({
          id: "bad-value",
          amount: 0,
          category: "Outros",
          financialDate:
            "2026-12-01",
        }),
        record({
          id: "outside",
          amount: 30,
          category: "Outros",
          financialDate:
            "2026-11-30",
        }),
        record({
          id: "valid",
          amount: 40,
          category: "Outros",
          financialDate:
            "2026-12-01",
        }),
      ],
    });

  assert.equal(
    snapshot.realized.total,
    40
  );

  assert.deepEqual(
    snapshot.quality,
    {
      inputRecords: 4,
      acceptedRecords: 1,
      outsidePeriodRecords: 1,
      invalidDateRecords: 1,
      invalidAmountRecords: 1,
      normalizedCategoryRecords: 0,
      normalizedSubcategoryRecords: 1,
    }
  );
});

test("rejeita intervalo financeiro invalido", () => {
  assert.throws(
    () =>
      buildFinancialSnapshot({
        records: [],
        today,
        period: {
          startDate: "2026-12-31",
          endDate: "2026-12-01",
          label: "inválido",
          complete: false,
        },
      }),
    /Intervalo financeiro inválido/
  );
});
