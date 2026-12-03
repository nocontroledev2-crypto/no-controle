import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateFinancialChange,
} from "../../app/features/financial-insights/financialChange";

test("energia aumentou R$ 20,40 e 9,5%", () => {
  const result =
    calculateFinancialChange(
      234.31,
      213.91
    );

  assert.deepEqual(result, {
    current: 234.31,
    previous: 213.91,
    amountDelta: 20.4,
    percentageDelta: 9.5,
    direction: "increase",
  });
});

test("academia caiu R$ 91,70 e 22,5%", () => {
  const result =
    calculateFinancialChange(
      316.2,
      407.9
    );

  assert.deepEqual(result, {
    current: 316.2,
    previous: 407.9,
    amountDelta: -91.7,
    percentageDelta: -22.5,
    direction: "decrease",
  });
});

test("cursos permaneceu igual", () => {
  const result =
    calculateFinancialChange(
      25.9,
      25.9
    );

  assert.deepEqual(result, {
    current: 25.9,
    previous: 25.9,
    amountDelta: 0,
    percentageDelta: 0,
    direction: "unchanged",
  });
});

test("periodo anterior zero nao gera percentual", () => {
  const result =
    calculateFinancialChange(
      100,
      0
    );

  assert.equal(
    result.percentageDelta,
    null
  );

  assert.equal(
    result.direction,
    "increase"
  );
});

test("valor negativo e rejeitado", () => {
  assert.throws(
    () =>
      calculateFinancialChange(
        -1,
        10
      ),
    /não negativo/
  );
});
