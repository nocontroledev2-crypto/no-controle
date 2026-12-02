export function roundCurrency(
  value: number
): number {
  return Number(value.toFixed(2));
}

export function roundPercentage(
  value: number
): number {
  return Number(value.toFixed(1));
}
