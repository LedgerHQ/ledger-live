import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import { isStakingTransactionIntent } from "@ledgerhq/coin-module-framework/utils";
import { PublicKey } from "@solana/web3.js";
import { StakeMeta } from "./network/chain/account/stake";
import { SolanaStake } from "./types";
import { assertUnreachable } from "./utils";

export {
  emptyStakingResources,
  findSolanaStakingPosition,
  listSolanaStakingPositions,
  requireStakePositionId,
  solanaActivationState,
  solanaStakesToStakingResources,
  stakeActions,
  stakeActivePercent,
} from "./logic/stakingResources";

export function isSolanaStakingTransactionIntent(intent: TransactionIntent): boolean {
  // Solana's own stake kinds do not all map to the framework's `intentType: "staking"`.
  return isStakingTransactionIntent(intent) || intent.type.startsWith("stake.");
}

export type Awaited<T> = T extends PromiseLike<infer U> ? U : T;

export const isValidBase58Address = (address: string): boolean => {
  try {
    return Boolean(new PublicKey(address));
  } catch {
    return false;
  }
};

export const isEd25519Address = (address: string): boolean => {
  return PublicKey.isOnCurve(new PublicKey(address).toBytes());
};

export function withdrawableFromStake({
  stakeAccBalance,
  activation,
  rentExemptReserve,
}: {
  stakeAccBalance: number;
  // Structural, not `SolanaStake["activation"]`, so a generic staking position fits too.
  activation: { state: SolanaStake["activation"]["state"]; active: number; activating: number };
  rentExemptReserve: number;
}) {
  switch (activation.state) {
    case "active":
      // Allow withdrawal of excess lamports above active stake (e.g. Jito MEV rewards).
      return stakeAccBalance - rentExemptReserve - activation.active;
    case "activating":
      // Per Solana docs: only lamports in excess of (effective + activating) may be withdrawn.
      // Without subtracting activating, effective=0 early in warmup makes the full principal
      // appear withdrawable — the on-chain tx would fail.
      return Math.max(
        0,
        stakeAccBalance - rentExemptReserve - activation.active - activation.activating,
      );
    case "deactivating":
      return stakeAccBalance - rentExemptReserve - activation.active;
    case "inactive":
      return stakeAccBalance;
    default:
      return assertUnreachable(activation.state);
  }
}

export function isStakeLockUpInForce({
  lockup,
  custodianAddress,
  epoch,
}: {
  lockup: StakeMeta["lockup"];
  custodianAddress: string;
  epoch: number;
}) {
  if (custodianAddress === lockup.custodian.toBase58()) {
    return false;
  }
  return lockup.unixTimestamp > Date.now() / 1000 || lockup.epoch > epoch;
}
