import { useMemo } from "react";
import { buildSwapNavigationState } from "LLD/features/Market/utils/swapNavigation";
import { useAccountTargetFromPathname } from "LLD/features/AccountDetail/hooks/useAccountDetailTarget";
import { useLegacyAccount } from "LLD/features/AccountDetail/hooks/legacy/useLegacyAccount";
import type { SwapViewModel } from "./types";
import { buildSwapWebViewKey } from "./useSwapViewModel";

export const useAccountSwapViewModel = (pathname: string): SwapViewModel => {
  const target = useAccountTargetFromPathname(pathname);
  const legacyAccount = useLegacyAccount(target?.accountUUID);

  return useMemo(() => {
    if (!target || !legacyAccount) {
      return { initialSwapState: undefined, webviewKey: buildSwapWebViewKey() };
    }
    return {
      initialSwapState: buildSwapNavigationState({
        defaultCurrency: target.currency,
        fromPath: pathname,
        account: legacyAccount,
      }),
      webviewKey: buildSwapWebViewKey(target.currency.id, legacyAccount.id),
    };
  }, [target, legacyAccount, pathname]);
};
