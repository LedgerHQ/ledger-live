import { useCallback } from "react";
import { useNavigate } from "react-router";
import { setTrackingSource, track } from "@shared/analytics";
import type { AssetNavigationMarketState } from "LLD/features/Assets/types";
import { getAssetDetailPath } from "LLD/utils/marketAssetNavigation";
import { setMarketCategory } from "~/renderer/actions/market";
import { useDispatch } from "LLD/hooks/redux";
import {
  PORTFOLIO_ASSET_SECTION_TRACKING_FLOW,
  PORTFOLIO_TRACKING_PAGE_NAME,
} from "LLD/utils/constants";

const TRACKING_SOURCE = "Portfolio";

export function useStocksSectionViewModel() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const navigateToAsset = useCallback(
    (currencyId: string, marketState: AssetNavigationMarketState, assetName: string) => {
      track("asset_clicked", {
        asset: assetName,
        page: PORTFOLIO_TRACKING_PAGE_NAME,
        flow: PORTFOLIO_ASSET_SECTION_TRACKING_FLOW,
        category: "stocks",
      });
      setTrackingSource(TRACKING_SOURCE);
      navigate(getAssetDetailPath(currencyId), {
        state: marketState,
      });
    },
    [navigate],
  );

  const onSeeAll = useCallback(() => {
    track("button_clicked", {
      button: "explore_all",
      type: "stocks",
      page: PORTFOLIO_TRACKING_PAGE_NAME,
    });
    setTrackingSource(TRACKING_SOURCE);
    dispatch(setMarketCategory("stocks"));
    navigate("/market");
  }, [dispatch, navigate]);

  return { navigateToAsset, onSeeAll };
}
