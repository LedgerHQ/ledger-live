import { useEffect, useRef } from "react";
import { useDispatch } from "~/context/hooks";
import type { AccountLike } from "@ledgerhq/types-live";
import { findSwapHistoryEntry } from "@ledgerhq/live-common/wallet-api/Exchange/transactionStatus/swapHistoryEntry";
import { openSwapTransactionStatusDrawer } from "~/reducers/swapTransactionStatusDrawer";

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
