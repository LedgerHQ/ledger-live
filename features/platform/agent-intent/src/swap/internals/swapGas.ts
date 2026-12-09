const DEX_GAS_LIMIT_MULTIPLIER = 1.5;
export const DEFAULT_DEX_GAS_LIMIT = 3_000_000;
const AGGREGATOR_GAS_LIMIT_MULTIPLIER = 1.3;

export function usableGasLimit(value: string | number | undefined): number | undefined {
  const gasLimit = Number(value);
  return Number.isSafeInteger(gasLimit) && gasLimit > 0 ? gasLimit : undefined;
}

export function adjustedDexGasLimit(estimate: number | undefined): number {
  const usableEstimate = usableGasLimit(estimate);
  if (usableEstimate === undefined) return DEFAULT_DEX_GAS_LIMIT;
  return Math.ceil(usableEstimate * DEX_GAS_LIMIT_MULTIPLIER);
}

export function adjustedAggregatorGasLimit(estimate: number): number {
  const multiplierInTenthsAvoidsFloatRounding = Math.round(AGGREGATOR_GAS_LIMIT_MULTIPLIER * 10);
  return Math.ceil((estimate * multiplierInTenthsAvoidsFloatRounding) / 10);
}
