import type BigNumber from "bignumber.js";
import type { FeeEstimation } from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import type { ZcashIntent } from "./utils/intent";
import { zip317MinimumFee } from "./utils/coinSelection";
import { planSend } from "./utils/planSend";

const toBigInt = (value: BigNumber) => BigInt(value.toFixed(0));

/**
 * ZIP-317 fee of the send. `parameters` holds only what the user sees anyway
 * (whether the inputs cover the send, the change, the amount actually sent,
 * the marginal fee): the generic flow stores them on the transaction and the
 * swap flow serializes them, so no selection detail (nullifier, outpoint) goes
 * there.
 */
export async function estimateFees(
  context: ZcashContext,
  currencyId: string,
  intent: ZcashIntent,
): Promise<FeeEstimation> {
  const plan = await planSend(context, currencyId, intent);
  return plan.sufficient
    ? {
        value: toBigInt(plan.fee),
        parameters: {
          sufficient: true,
          change: toBigInt(plan.change),
          amount: toBigInt(plan.amount),
          marginalFee: BigInt(plan.marginalFee),
        },
      }
    : {
        // As the bridge's status shows it when nothing can be selected: the ZIP-317 minimum.
        value: BigInt(zip317MinimumFee(plan.marginalFee)),
        parameters: { sufficient: false, amount: toBigInt(plan.amount) },
      };
}
