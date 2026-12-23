import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import { triggerConstantContract } from "../network";
import { abiEncodeTrc20Transfer } from "../network/utils";

/** Energy a TRC-20 transfer uses, simulated on the node. Addresses are TRON hex. Throws rather than
 * return a figure the simulation didn't give. */
export async function simulateTransferEnergy(
  logger: Logger,
  config: TronCoinConfig,
  transfer: { owner: string; contract: string; recipient: string; amount: BigNumber },
): Promise<number> {
  const response = await triggerConstantContract(logger, config, {
    ownerAddress: transfer.owner,
    contractAddress: transfer.contract,
    functionSelector: "transfer(address,uint256)",
    parameter: abiEncodeTrc20Transfer(transfer.recipient, transfer.amount),
  });
  // A reverted simulation reports an unreliable energy_used — surface it. java-tron keeps
  // `result.result` true on a REVERT and flags it only on the returned transaction.
  const reverted = response.transaction?.ret?.[0]?.ret === "FAILED";
  if (response.result?.result === false || reverted) {
    throw new Error(
      `triggerConstantContract failed: ${response.result?.code ?? "unknown"} ${response.result?.message ?? ""}`.trim(),
    );
  }
  // A successful simulation that omits energy_used (or returns a non-numeric value) is uncertainty,
  // not "0 energy". Defaulting to 0 would let a TRC20 transfer report a zero/under-stated fee; throw
  // so callers fall back to the pessimistic flat fee instead.
  const energyUsed = response.energy_used;
  if (energyUsed === undefined || !Number.isFinite(energyUsed)) {
    throw new Error("triggerConstantContract returned no energy_used for a TRC20 transfer");
  }
  return energyUsed;
}
