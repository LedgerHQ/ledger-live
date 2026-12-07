import { useEffect, useRef } from "react";
import { useDispatch } from "LLD/hooks/redux";
import type { AccountLike } from "@ledgerhq/types-live";
import { flattenAccounts } from "@ledgerhq/live-common/account/index";
import { findSwapHistoryEntry } from "@ledgerhq/live-common/wallet-api/Exchange/transactionStatus/swapHistoryEntry";
import { openSwapTransactionStatusDialog } from "LLD/features/SwapTransactionStatusDialog/swapTransactionStatusDialog";

export function useAutoOpenSwapDialog(autoOpenSwapId: string | undefined, accounts: AccountLike[]) {
  const dispatch = useDispatch();
  const lastAutoOpenedSwapId = useRef<string | null>(null);

  useEffect(() => {
    if (!autoOpenSwapId || lastAutoOpenedSwapId.current === autoOpenSwapId) return;

    const { entry } = findSwapHistoryEntry(flattenAccounts(accounts), autoOpenSwapId) ?? {};

    if (entry) {
      lastAutoOpenedSwapId.current = autoOpenSwapId;
      dispatch(openSwapTransactionStatusDialog({ swapId: entry.swapId, provider: entry.provider }));
    }
  }, [autoOpenSwapId, dispatch, accounts]);
}
