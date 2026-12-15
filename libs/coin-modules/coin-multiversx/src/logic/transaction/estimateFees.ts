import type {
  FeeEstimation,
  StakingTransactionIntent,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { GAS_PRICE, GAS_PRICE_MODIFIER } from "../../constants";
import { assertGasLimitCoversData, getGasAndData, getMinGasLimitForData } from "../utils";

// Same split as the SDK's `computeTransactionFee`: the minimum gas for the data at the full
// gas price, the rest at the gas price scaled by the modifier.
function getFee(gasLimit: bigint, data: string | undefined): bigint {
  assertGasLimitCoversData(gasLimit, data);

  const minGasLimit = getMinGasLimitForData(data);
  const gasPrice = BigInt(GAS_PRICE);
  const executionGasPrice = BigInt(Math.round(GAS_PRICE * GAS_PRICE_MODIFIER));

  return minGasLimit * gasPrice + (gasLimit - minGasLimit) * executionGasPrice;
}

/**
 * Estimate fees for a MultiversX transaction intent.
 *
 * Gas limits per mode:
 *   - native transfer: MIN_GAS_LIMIT (50,000)
 *   - ESDT transfer: 500,000
 *   - delegate / reDelegateRewards / unDelegate / withdraw: 75,000,000
 *   - claimRewards: 6,000,000
 */
export async function estimateFees(
  intent: TransactionIntent | StakingTransactionIntent,
  customFeesParameters?: FeeEstimation["parameters"],
): Promise<FeeEstimation> {
  const { gasLimit, data } = getGasAndData(intent);

  if (customFeesParameters?.gasLimit !== undefined && customFeesParameters.gasLimit !== null) {
    // gasLimit is typed `unknown` (FeeEstimation.parameters: Record<string, unknown>).
    // Convert via String() so both number and bigint work without a type assertion,
    // and an invalid value throws instead of being silently coerced.
    return {
      value: getFee(BigInt(String(customFeesParameters.gasLimit)), data),
      parameters: customFeesParameters,
    };
  }

  return {
    value: getFee(BigInt(gasLimit), data),
    parameters: { gasLimit },
  };
}
