import type {
  BufferTxData,
  FeeEstimation,
  MemoNotSupported,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import type { CeloCoinConfig } from "../config";
import { celoEstimateGas } from "../network/client";
import { isRevertLike } from "../network/rpcErrors";
import { getFeeMarketGasParams } from "../network/sdk";
import { getGasLimitMultiplier, getStakingFallbackGasLimit } from "../tuning";
import { buildTxParams } from "./buildTxParams";
import { resolveFeeCurrency } from "./feeCurrency";
import { isCeloStakingIntent } from "./stakingIntent";
import type { CeloFeeParameters } from "./types";

/**
 * Estimates the network fee for a Celo transaction intent, honoring CIP-64 fee
 * abstraction (gas paid in an ERC-20 such as USDC/USDT).
 *
 * The fee currency is read from `customFeesParameters.feeCurrency` (a token
 * contract or adapter address) because the framework `TransactionIntent` has no
 * fee-currency field. The returned `parameters` ({@link CeloFeeParameters}) are
 * passed straight back into `craftTransaction` to build the priced transaction.
 *
 * Gas units are inflated by `fees.gasLimitMultiplier` (matching the Celo bridge)
 * to absorb estimation drift between estimate and broadcast.
 */
export const estimateFees = async (
  config: CeloCoinConfig,
  intent: TransactionIntent<MemoNotSupported, BufferTxData>,
  customFeesParameters?: FeeEstimation["parameters"],
): Promise<FeeEstimation> => {
  const feeCurrency = resolveFeeCurrency(customFeesParameters?.feeCurrency as string | undefined);
  const { to, data, value } = await buildTxParams(config, intent, feeCurrency);

  const { maxFeePerGas, maxPriorityFeePerGas } = await getFeeMarketGasParams(config, feeCurrency);

  // Only a revert (see isRevertLike) may fall back to a fixed ceiling; transient failures must surface.
  let gasLimit: bigint;
  try {
    const estimatedGas = await celoEstimateGas(config, {
      from: intent.sender as `0x${string}`,
      to,
      data,
      value,
      ...(feeCurrency ? { feeCurrency } : {}),
    });
    gasLimit = estimatedGas * BigInt(getGasLimitMultiplier(config));
  } catch (error) {
    if (!isCeloStakingIntent(intent) || !isRevertLike(error)) throw error;
    gasLimit = getStakingFallbackGasLimit(config);
  }

  const parameters: CeloFeeParameters = {
    maxFeePerGas,
    maxPriorityFeePerGas,
    gasLimit,
    ...(feeCurrency ? { feeCurrency } : {}),
    type: feeCurrency ? "cip64" : "eip1559",
  };

  return { value: maxFeePerGas * gasLimit, parameters };
};

export default estimateFees;
