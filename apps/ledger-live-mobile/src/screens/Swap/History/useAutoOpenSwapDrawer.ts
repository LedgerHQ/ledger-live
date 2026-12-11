import { useEffect, useRef } from "react";
import { useDispatch } from "~/context/hooks";
import type { AccountLike } from "@ledgerhq/types-live";
import { findSwapHistoryEntry } from "@ledgerhq/live-common/wallet-api/Exchange/transactionStatus/swapHistoryEntry";
import { openSwapTransactionStatusDrawer } from "~/reducers/swapTransactionStatusDrawer";

/**
 * Opens the swap transaction status drawer for the swap matching `autoOpenSwapId`
 * as soon as its swap history entry is saved.
 *
 * Tracks the last auto-opened swapId (rather than a one-shot flag) so it keeps retrying
 * across syncs until a match is found, and re-opens if a different swapId is passed to an
 * already-mounted screen.
 */
export function useAutoOpenSwapDrawer(autoOpenSwapId: string | undefined, accounts: AccountLike[]) {
  const dispatch = useDispatch();
  const lastAutoOpenedSwapId = useRef<string | null>(null);

  useEffect(() => {
    if (!autoOpenSwapId || lastAutoOpenedSwapId.current === autoOpenSwapId) return;

    const { entry } = findSwapHistoryEntry(accounts, autoOpenSwapId) ?? {};

    if (entry) {
      lastAutoOpenedSwapId.current = autoOpenSwapId;
      dispatch(openSwapTransactionStatusDrawer({ swapId: entry.swapId, provider: entry.provider }));
    }
  }, [autoOpenSwapId, dispatch, accounts]);
}
