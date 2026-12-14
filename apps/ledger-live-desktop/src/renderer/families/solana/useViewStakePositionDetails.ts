import { useCallback } from "react";
import type { SolanaAccount } from "@ledgerhq/live-common/families/solana/types";
import { useStakePositionOpener, type StakePositionIntent } from "@features/flow-stake-position";
import { useFeature } from "@features/platform-feature-flags";

/** The row action that opens a delegation in the stake position dialog. */
export const VIEW_STAKE_POSITION_DETAILS = "VIEW_STAKE_POSITION_DETAILS";

/** The delegation actions (by modal name) the dialog takes over: it opens on the exit to confirm. */
export const EXIT_INTENT_BY_MODAL: Readonly<Partial<Record<string, StakePositionIntent>>> = {
  MODAL_SOLANA_DELEGATION_DEACTIVATE: "deactivate",
  MODAL_SOLANA_DELEGATION_WITHDRAW: "withdraw",
};

/**
 * Opens a delegation of the account page in the stake position dialog, on the confirmation of an
 * exit when it has an intent. Undefined while the entry
 * is off: it needs the flag's `accountPage` param and a mainnet account. Remote flag values are
 * not parsed with the flag schema, so only a literal `true` turns the param on.
 */
export function useViewStakePositionDetails(
  account: SolanaAccount,
): ((positionId: string, intent?: StakePositionIntent) => void) | undefined {
  const feature = useFeature("ptxEarnSolStaking");
  const openStakePosition = useStakePositionOpener("account");
  const accountId = account.id;
  const viewDetails = useCallback(
    (positionId: string, intent?: StakePositionIntent) =>
      openStakePosition({ accountId, positionId, intent }),
    [accountId, openStakePosition],
  );

  const isOn =
    feature?.enabled === true &&
    feature.params?.accountPage === true &&
    account.currency.id === "solana";
  return isOn ? viewDetails : undefined;
}
