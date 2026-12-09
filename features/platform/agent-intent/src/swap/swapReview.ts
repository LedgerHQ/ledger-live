import { isNativeAssetId } from "../display/assets";
import { decimalToUnits } from "./internals/swapAmounts";
import { adjustedAggregatorGasLimit, usableGasLimit } from "./internals/swapGas";
import {
  isSupportedQuoteProvider,
  quoteDexProvider,
  SWAP_PROVIDERS,
  type SwapProviderRegistry,
} from "./swapProviders";
import type { SwapQuote } from "./swapQuote";

const DEX_FEE_GAS_LIMIT_WITHOUT_ESTIMATE = 300_000;
const DEX_FEE_GAS_LIMIT_MULTIPLIER = 2;
const HUNDREDTHS_OF_A_PERCENT = 10_000n;

function fractionDigits(amount: string): number {
  return amount.split(".")[1]?.length ?? 0;
}

function unitsAtCommonScale(a: string, b: string): [bigint, bigint] | undefined {
  const scale = Math.max(fractionDigits(a), fractionDigits(b));
  try {
    return [decimalToUnits(a, scale), decimalToUnits(b, scale)];
  } catch {
    return undefined;
  }
}

export function compareSwapAmounts(a: string, b: string): -1 | 0 | 1 | undefined {
  const units = unitsAtCommonScale(a, b);
  if (!units) return undefined;
  const [left, right] = units;
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function swapQuoteChangePercent(proposed: string, quoted: string): number | undefined {
  const units = unitsAtCommonScale(proposed, quoted);
  if (!units || units[0] === 0n) return undefined;
  const [proposedUnits, quotedUnits] = units;
  const changeInHundredths =
    ((quotedUnits - proposedUnits) * HUNDREDTHS_OF_A_PERCENT) / proposedUnits;
  return Number(changeInHundredths) / 100;
}

export function hasInsufficientSwapBalance(
  fromAsset: string,
  fromAmount: string,
  balance: string | undefined,
): boolean {
  if (balance === undefined) return false;
  const comparison = compareSwapAmounts(fromAmount, balance);
  if (comparison === undefined) return false;
  const nativeSaleLeavesNothingForGas = isNativeAssetId(fromAsset) && comparison === 0;
  return comparison > 0 || nativeSaleLeavesNothingForGas;
}

export function swapFeeGasLimit(
  quote: SwapQuote,
  providers: SwapProviderRegistry = SWAP_PROVIDERS,
): number | undefined {
  if (!isSupportedQuoteProvider(quote, providers)) return undefined;
  const quoted = usableGasLimit(quote.gasLimit);
  if (quoteDexProvider(quote, providers)) {
    return (quoted ?? DEX_FEE_GAS_LIMIT_WITHOUT_ESTIMATE) * DEX_FEE_GAS_LIMIT_MULTIPLIER;
  }
  return quoted === undefined ? undefined : adjustedAggregatorGasLimit(quoted);
}
