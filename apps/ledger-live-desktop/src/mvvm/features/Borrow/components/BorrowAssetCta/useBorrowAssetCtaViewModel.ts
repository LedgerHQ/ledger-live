import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  getBorrowAssetEntry,
  resolveBorrowAssetTarget,
  type BorrowAssetTarget,
} from "@features/platform-borrow";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import type { DistributionItem } from "@ledgerhq/types-live";
import { useBorrowLiveConfig } from "LLD/features/Borrow/hooks/useBorrowLiveConfig";
import { getFundedCurrencyIds } from "LLD/features/Borrow/utils/getFundedCurrencyIds";
import { BORROW_ASSET_CTA_TRACKING_ID } from "./constants";

export type BorrowAssetCtaProps = Readonly<{
  distributionItem: DistributionItem | undefined;
  trackingPage: string;
}>;

export type BorrowAssetCtaViewModel = Readonly<{
  target: BorrowAssetTarget | undefined;
  ticker: string;
  trackingPage: string;
  onClick: () => void;
}>;

export function useBorrowAssetCtaViewModel({
  distributionItem,
  trackingPage,
}: BorrowAssetCtaProps): BorrowAssetCtaViewModel {
  const borrowLiveApp = useBorrowLiveConfig();
  const borrowMarkets = useFeature("borrowMarkets");
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isBorrowEnabled = !!borrowLiveApp?.enabled && !!borrowMarkets?.enabled;
  const markets = borrowMarkets?.params?.markets;
  const accounts = distributionItem?.accounts;

  const target = useMemo(() => {
    if (!isBorrowEnabled || !accounts) return undefined;
    return resolveBorrowAssetTarget({ markets, fundedCurrencyIds: getFundedCurrencyIds(accounts) });
  }, [isBorrowEnabled, markets, accounts]);

  const onClick = useCallback(() => {
    if (!target) return;
    track("button_clicked", {
      button: BORROW_ASSET_CTA_TRACKING_ID,
      flow: "borrow",
      page: trackingPage,
      currency: target.currencyId,
      role: target.role,
    });
    navigate("/borrow", {
      state: { ...getBorrowAssetEntry(target), returnTo: pathname, openId: String(Date.now()) },
    });
  }, [navigate, pathname, target, trackingPage]);

  return {
    target,
    ticker: distributionItem?.currency.ticker ?? "",
    trackingPage,
    onClick,
  };
}
