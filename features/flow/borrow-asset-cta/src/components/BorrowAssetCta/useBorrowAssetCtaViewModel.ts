import { useCallback, useMemo } from "react";
import { getBorrowAssetEntry, resolveBorrowAssetTarget } from "@features/platform-borrow";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import type { TrackProps } from "@shared/analytics-react";
import { useTranslation } from "@shared/i18n";
import type { BorrowAssetCtaProps } from "./BorrowAssetCta.types";
import type { BorrowAssetCtaViewProps } from "./BorrowAssetCtaView.types";
import { BORROW_ASSET_CTA_TRACKING_ID } from "../../internals";

type BorrowAssetCtaViewModel = Readonly<{
  impressionKey: string;
  impression: TrackProps;
  view: BorrowAssetCtaViewProps;
}>;

export function useBorrowAssetCtaViewModel({
  fundedCurrencyTickers,
  page,
  onOpenBorrow,
}: BorrowAssetCtaProps): BorrowAssetCtaViewModel | undefined {
  const borrowLiveApp = useFeature("ptxBorrowLiveApp");
  const borrowMarkets = useFeature("borrowMarkets");
  const { t } = useTranslation();

  const isBorrowEnabled = !!borrowLiveApp?.enabled && !!borrowMarkets?.enabled;
  const markets = borrowMarkets?.params?.markets;

  const target = useMemo(
    function resolveTarget() {
      if (!isBorrowEnabled) return undefined;
      return resolveBorrowAssetTarget({
        markets,
        fundedCurrencyIds: new Set(fundedCurrencyTickers.keys()),
      });
    },
    [isBorrowEnabled, markets, fundedCurrencyTickers],
  );

  const openBorrow = useCallback(
    function openBorrow() {
      if (!target) return;
      track("button_clicked", {
        button: BORROW_ASSET_CTA_TRACKING_ID,
        flow: "borrow",
        page,
        currency: target.currencyId,
        role: target.role,
      });
      onOpenBorrow(getBorrowAssetEntry(target));
    },
    [onOpenBorrow, page, target],
  );

  if (!target) return undefined;

  const ticker = fundedCurrencyTickers.get(target.currencyId) ?? "";

  return {
    impressionKey: `${target.role}:${target.currencyId}`,
    impression: {
      onMount: true,
      event: "banner_impression",
      banner: BORROW_ASSET_CTA_TRACKING_ID,
      flow: "borrow",
      page,
      currency: target.currencyId,
      role: target.role,
    },
    view: {
      sectionTitle: t("portfolio.borrowEntry.title"),
      cardTitle:
        target.role === "loan"
          ? t("borrowAssetCta.loanTitle", { ticker })
          : t("portfolio.borrowEntry.cardTitle"),
      description: t("portfolio.borrowEntry.cardDescription"),
      actionLabel: t("portfolio.borrowEntry.cta"),
      onOpen: openBorrow,
    },
  };
}
