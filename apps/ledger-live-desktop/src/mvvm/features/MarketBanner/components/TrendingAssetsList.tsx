import React, { useCallback } from "react";
import { useNavigate } from "react-router";
import { MarketItemPerformer } from "@ledgerhq/live-common/market/utils/types";
import { ViewAllTile } from "./ViewAllTile";
import { TrendingAssetTile } from "./TrendingAssetTile";
import SkeletonList from "./SkeletonList";
import GenericError from "./GenericError";
import { setTrackingSource, track } from "@shared/analytics";
import { useAssetTrackingCategory } from "@features/platform-aggregated-assets";
import { FearAndGreed, isMoodIndexAvailable } from "@features/flow-fear-and-greed";
import { ArcGaugeIndicator } from "LLD/components/ArcGaugeIndicator";
import { getParsedSystemDeviceLocale } from "~/helpers/systemLocale";
import { HorizontalScroll } from "@shared/ui-horizontal-scroll/web";
import {
  PORTFOLIO_MARKET_BANNER_TRACKING_FLOW,
  PORTFOLIO_TRACKING_PAGE_NAME,
} from "LLD/utils/constants";
import { getAssetDetailPath } from "LLD/utils/marketAssetNavigation";
import { MARKET_BANNER_TRACKING_SOURCE } from "../utils/constants";

type TrendingAssetsListProps = {
  readonly items: MarketItemPerformer[];
  readonly isLoading: boolean;
  readonly isError: boolean;
};

export const TrendingAssetsList = ({ items, isLoading, isError }: TrendingAssetsListProps) => {
  const navigate = useNavigate();
  const { region } = getParsedSystemDeviceLocale();
  const getCategory = useAssetTrackingCategory("lld", __APP_VERSION__);

  const onAssetClick = useCallback(
    (item: MarketItemPerformer) => () => {
      track("asset_clicked", {
        asset: item.name,
        page: PORTFOLIO_TRACKING_PAGE_NAME,
        flow: PORTFOLIO_MARKET_BANNER_TRACKING_FLOW,
        category: getCategory(item),
      });
      setTrackingSource(MARKET_BANNER_TRACKING_SOURCE);
      navigate(getAssetDetailPath(item.id), {
        state: { id: item.id, ledgerIds: item.ledgerIds },
      });
    },
    [navigate, getCategory],
  );

  let assets: React.ReactNode = null;
  if (isLoading) {
    assets = <SkeletonList />;
  } else if (isError) {
    assets = <GenericError />;
  } else if (items.length > 0) {
    assets = (
      <div data-testid="trending-assets-list" className="contents">
        {items.map(item => (
          <TrendingAssetTile key={item.id} item={item} onNavigate={onAssetClick} />
        ))}
        <ViewAllTile />
      </div>
    );
  }

  return (
    <HorizontalScroll
      data-testid="market-banner-carousel"
      scrollContainerTestId="scroll-container"
      scrollContainerClassName="flex flex-col py-2"
    >
      <div className="flex w-max items-stretch gap-8">
        {isMoodIndexAvailable(region) ? <FearAndGreed Gauge={ArcGaugeIndicator} /> : null}
        {assets}
      </div>
    </HorizontalScroll>
  );
};
