import { useCallback, useState } from "react";
import type { AssetDetailAboutContent } from "@features/flow-asset-detail-about";
import type { AssetDetailNewsContent } from "@features/flow-asset-detail-news";
import { useFeature } from "@features/platform-feature-flags";

type Params = Readonly<{
  assetKey?: string;
  marketId?: string;
  ledgerId?: string;
  isMarketLoading: boolean;
}>;

type PageProperties = Record<string, boolean | number>;

type Report<Content> = Readonly<{ assetKey?: string; content: Content }>;

function resolveNewsCount(
  report: Report<AssetDetailNewsContent> | undefined,
  assetKey: string | undefined,
  marketId: string | undefined,
) {
  if (!marketId) return 0;
  const content = report && report.assetKey === assetKey ? report.content : undefined;
  return content?.isLoaded ? content.newsCount : undefined;
}

function resolveAbout(
  report: Report<AssetDetailAboutContent> | undefined,
  assetKey: string | undefined,
  ledgerId: string | undefined,
) {
  if (!ledgerId) return { hasDescription: false, hasLinks: false };
  const content = report && report.assetKey === assetKey ? report.content : undefined;
  return content?.isLoaded ? content : undefined;
}

/**
 * `pageProperties` stays undefined until the market data and both sections are settled, then keeps
 * the first settled values for the asset, so a later refetch cannot send another page view.
 */
export function useAssetNewsPageProperties({
  assetKey,
  marketId,
  ledgerId,
  isMarketLoading,
}: Params) {
  const isEnabled = useFeature("assetNews")?.enabled === true;
  const [news, setNews] = useState<Report<AssetDetailNewsContent>>();
  const [about, setAbout] = useState<Report<AssetDetailAboutContent>>();
  const [settled, setSettled] = useState<Report<PageProperties>>();

  const onNewsContentChange = useCallback(
    (content: AssetDetailNewsContent) => setNews({ assetKey, content }),
    [assetKey],
  );
  const onAboutContentChange = useCallback(
    (content: AssetDetailAboutContent) => setAbout({ assetKey, content }),
    [assetKey],
  );

  const newsCount = resolveNewsCount(news, assetKey, marketId);
  const aboutContent = resolveAbout(about, assetKey, ledgerId);
  const isSettled = !isMarketLoading && newsCount !== undefined && aboutContent !== undefined;

  if (isEnabled && isSettled && (!settled || settled.assetKey !== assetKey)) {
    setSettled({
      assetKey,
      content: {
        newsCount,
        hasDescription: aboutContent.hasDescription,
        hasLinks: aboutContent.hasLinks,
      },
    });
  }

  const pageProperties = isEnabled ? settledFor(settled, assetKey) : ({} satisfies PageProperties);

  return { pageProperties, onNewsContentChange, onAboutContentChange };
}

function settledFor(settled: Report<PageProperties> | undefined, assetKey: string | undefined) {
  return settled && settled.assetKey === assetKey ? settled.content : undefined;
}
