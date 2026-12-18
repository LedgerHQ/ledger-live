import type { SolanaStakingPosition } from "@ledgerhq/live-common/families/solana/types";

/**
 * Whether a deactivated stake can be delegated again: it names a validator, and the account holds
 * its stake authority, which the Activate flow needs to delegate. A missing flag reads as held.
 */
export function canActivateStake(position: SolanaStakingPosition): boolean {
  return !!position.validatorAddress && position.canStake !== false;
}
