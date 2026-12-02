import {
  roundCurrency,
  roundPercentage,
} from "./moneyMath";

import type {
  FinancialChange,
  FinancialDirection,
} from "./types";

function validateAmount(
  value: number,
  label: string
) {
  if (
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new Error(
      `${label} deve ser um valor finito e não negativo.`
    );
  }
}

export function calculateFinancialChange(
  current: number,
  previous: number
): FinancialChange {
  validateAmount(current, "current");
  validateAmount(previous, "previous");

  const normalizedCurrent =
    roundCurrency(current);

  const normalizedPrevious =
    roundCurrency(previous);

  const amountDelta =
    roundCurrency(
      normalizedCurrent -
      normalizedPrevious
    );

  const percentageDelta =
    normalizedPrevious > 0
      ? roundPercentage(
          (
            amountDelta /
            normalizedPrevious
          ) * 100
        )
      : null;

  const direction: FinancialDirection =
    amountDelta > 0
      ? "increase"
      : amountDelta < 0
        ? "decrease"
        : "unchanged";

  return {
    current: normalizedCurrent,
    previous: normalizedPrevious,
    amountDelta,
    percentageDelta,
    direction,
  };
}
