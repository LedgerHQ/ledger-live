import type { FeeEstimation } from "@ledgerhq/coin-module-framework/api/index";
import type { IcpParams } from "../tuning";
import type { IcpIntent } from "./intent";
import { isNeuronCommandIntent } from "./neuronCommand";

/**
 * The ledger's transfer fee, for a send or a stake transfer. A neuron command charges nothing to the
 * account, so it never reads the fee.
 */
export function estimateFees(
  intent: IcpIntent,
  params: Pick<IcpParams, "transferFee">,
): FeeEstimation {
  return { value: isNeuronCommandIntent(intent) ? 0n : params.transferFee };
}
