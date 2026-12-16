import { useMemo } from "react";
import { useGetMarketAssetNewsQuery } from "@domain/api-market-asset-news";
import { useFeature } from "@features/platform-feature-flags";
import { useI18n, useTranslation } from "@shared/i18n";
import { useOpenLink } from "@shared/linking";
import { getTimeAgo } from "./logic/getTimeAgo";
import { useNow } from "./useNow";
import type { AssetDetailNewsProps } from "./AssetDetailNews.types";
import type { AssetDetailNewsViewProps } from "./AssetDetailNewsView.types";

const AGE_REFRESH_INTERVAL_MS = 60_000;

export function useAssetDetailNewsViewModel({
  marketId,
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

  return { title: t("assetDetailNews.title"), cards, onOpenNews: openLink };
}
