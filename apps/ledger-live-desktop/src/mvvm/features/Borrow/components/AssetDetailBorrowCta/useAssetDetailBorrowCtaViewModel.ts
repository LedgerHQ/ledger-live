import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { createBorrowOpenId, type BorrowEntry } from "@features/platform-borrow";
import type { DistributionItem } from "@ledgerhq/types-live";
import { getFundedCurrencyTickers } from "LLD/features/Borrow/utils/getFundedCurrencyTickers";

export function useAssetDetailBorrowCtaViewModel(distributionItem: DistributionItem | undefined) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const accounts = distributionItem?.accounts;

  const fundedCurrencyTickers = useMemo(() => getFundedCurrencyTickers(accounts ?? []), [accounts]);

  const onOpenBorrow = useCallback(
    function onOpenBorrow(entry: BorrowEntry) {
      navigate("/borrow", {
        state: { ...entry, returnTo: pathname, openId: createBorrowOpenId() },
      });
    },
    [navigate, pathname],
  );

  return { fundedCurrencyTickers, onOpenBorrow };
}
