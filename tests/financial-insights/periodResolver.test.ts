import test from "node:test";
import assert from "node:assert/strict";

import {
  resolveFinancialPeriod,
} from "../../app/features/financial-insights/periodResolver";

const today =
  new Date(2026, 11, 2, 15, 30);

test("esta semana compara intervalo equivalente", () => {
  const result =
    resolveFinancialPeriod({
      period: "week",
      today,
    });

  assert.equal(
    result.current.startDate,
    "2026-11-30"
  );

  assert.equal(
    result.current.endDate,
    "2026-12-02"
  );

  assert.equal(
    result.previous?.startDate,
    "2026-11-23"
  );

  assert.equal(
    result.previous?.endDate,
    "2026-11-25"
  );

  assert.equal(
    result.strategy,
    "previous_equal_interval"
  );
});

test("semana passada compara semana retrasada completa", () => {
  const result =
    resolveFinancialPeriod({
      period: "weekPrev",
      today,
    });

  assert.equal(
    result.current.startDate,
    "2026-11-23"
  );

  assert.equal(
    result.current.endDate,
    "2026-11-29"
  );

  assert.equal(
    result.previous?.startDate,
    "2026-11-16"
  );

  assert.equal(
    result.previous?.endDate,
    "2026-11-22"
  );

  assert.equal(
    result.current.complete,
    true
  );
});

test("este mes compara mesmos dias do mes anterior", () => {
  const result =
    resolveFinancialPeriod({
      period: "month",
      today,
    });

  assert.equal(
    result.current.startDate,
    "2026-12-01"
  );

  assert.equal(
    result.current.endDate,
    "2026-12-02"
  );

  assert.equal(
    result.previous?.startDate,
    "2026-11-01"
  );

  assert.equal(
    result.previous?.endDate,
    "2026-11-02"
  );
});

test("mes passado compara meses completos", () => {
  const result =
    resolveFinancialPeriod({
      period: "monthPrev",
      today,
    });

  assert.equal(
    result.current.startDate,
    "2026-11-01"
  );

  assert.equal(
    result.current.endDate,
    "2026-11-30"
  );

  assert.equal(
    result.previous?.startDate,
    "2026-10-01"
  );

  assert.equal(
    result.previous?.endDate,
    "2026-10-31"
  );

  assert.equal(
    result.current.label,
    "novembro de 2026"
  );

  assert.equal(
    result.previous?.label,
    "outubro de 2026"
  );
});

test("janeiro resolve dezembro do ano anterior", () => {
  const result =
    resolveFinancialPeriod({
      period: "month",
      today:
        new Date(
          2027,
          0,
          5,
          12
        ),
    });

  assert.equal(
    result.previous?.startDate,
    "2026-12-01"
  );

  assert.equal(
    result.previous?.endDate,
    "2026-12-05"
  );
});

test("este ano compara mesmo intervalo anterior", () => {
  const result =
    resolveFinancialPeriod({
      period: "year",
      today,
    });

  assert.equal(
    result.current.startDate,
    "2026-01-01"
  );

  assert.equal(
    result.current.endDate,
    "2026-12-02"
  );

  assert.equal(
    result.previous?.startDate,
    "2025-01-01"
  );

  assert.equal(
    result.previous?.endDate,
    "2025-12-02"
  );
});

test("personalizado nao compara automaticamente", () => {
  const result =
    resolveFinancialPeriod({
      period: "custom",
      today,
      customStartDate:
        "2026-08-07",
      customEndDate:
        "2026-09-23",
    });

  assert.equal(
    result.previous,
    null
  );

  assert.equal(
    result.strategy,
    "none"
  );

  assert.equal(
    result.current.label,
    "07/08/2026 a 23/09/2026"
  );
});

test("todo o periodo nao compara automaticamente", () => {
  const result =
    resolveFinancialPeriod({
      period: "all",
      today,
    });

  assert.equal(
    result.previous,
    null
  );

  assert.equal(
    result.strategy,
    "none"
  );
});
