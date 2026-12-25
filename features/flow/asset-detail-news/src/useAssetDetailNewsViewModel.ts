import { useCallback, useEffect, useMemo } from "react";
import { useGetMarketAssetNewsQuery } from "@domain/api-market-asset-news";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { useI18n, useTranslation } from "@shared/i18n";
import { useOpenLink } from "@shared/linking";
import { getTimeAgo } from "./logic/getTimeAgo";
import { useNow } from "./useNow";
import type { AssetDetailNewsProps } from "./AssetDetailNews.types";
import type { AssetDetailNewsViewProps } from "./AssetDetailNewsView.types";

const AGE_REFRESH_INTERVAL_MS = 60_000;
const TRACKING_PAGE = "Asset";

export function useAssetDetailNewsViewModel({
  marketId,
  currencyId,
  onContentChange,
}: AssetDetailNewsProps): AssetDetailNewsViewProps {
  const { t } = useTranslation();
  const { language: lang } = useI18n();
  const openLink = useOpenLink();
  const isEnabled = useFeature("assetNews")?.enabled === true;
  const { currentData: news, isError } = useGetMarketAssetNewsQuery(
    { marketId: marketId ?? "", lang },
    { skip: !isEnabled || !marketId },
  );

  const visibleNews = isEnabled && marketId && !isError ? news : undefined;
  const now = useNow(Boolean(visibleNews?.length), AGE_REFRESH_INTERVAL_MS);

  const cards = useMemo(
    () =>
      (visibleNews ?? []).map(item => {
        const { unit, count } = getTimeAgo(item.publishedAt, now);
        return {
          url: item.url,
          title: item.title,
          source: item.source,
          publishedAgo: t(`assetDetailNews.timeAgo.${unit}`, { count }),
          imageUrl: item.imageUrl,
        };
      }),
    [visibleNews, now, t],
  );

  const isLoaded = isEnabled && Boolean(marketId) && (isError || news !== undefined);
  const newsCount = cards.length;
  useEffect(() => {
    onContentChange?.({ isLoaded, newsCount });
  }, [onContentChange, isLoaded, newsCount]);

  const onOpenNews = useCallback(
    (url: string, position: number) => {
      track("button_clicked", { button: "news", page: TRACKING_PAGE, position, asset: currencyId });
      openLink(url, {
        inApp: {
          enableBarCollapsing: true,
          showTitle: true,
          enableDefaultShareMenuItem: true,
        },
      });
    },
    [currencyId, openLink],
  );
  const onPreviousNews = useCallback(
    () => void track("button_clicked", { button: "news previous", page: TRACKING_PAGE }),
    [],
  );
  const onNextNews = useCallback(
    () => void track("button_clicked", { button: "news next", page: TRACKING_PAGE }),
    [],
  );

  return { title: t("assetDetailNews.title"), cards, onOpenNews, onPreviousNews, onNextNews };
}
