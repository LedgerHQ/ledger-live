import { useCallback, useEffect, useState } from "react";
import { useGetMarketAssetAboutQuery } from "@domain/api-market-asset-about";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { useI18n, useTranslation } from "@shared/i18n";
import { useOpenLink } from "@shared/linking";
import { getAboutLinks, type AboutLinkId } from "./logic/getAboutLinks";
import { truncateDescription } from "./logic/truncateDescription";
import type { AssetDetailAboutProps } from "./AssetDetailAbout.types";
import type { AssetDetailAboutViewProps } from "./AssetDetailAboutView.types";

const TRACKING_PAGE = "Asset";
const LINK_BUTTONS: Record<AboutLinkId, string> = {
  website: "website",
  twitter: "x (twitter)",
  whitepaper: "white paper",
};

export function useAssetDetailAboutViewModel({
  ledgerId,
  onContentChange,
}: AssetDetailAboutProps): AssetDetailAboutViewProps {
  const { t } = useTranslation();
  const { language: lang } = useI18n();
  const openLink = useOpenLink();
  const isEnabled = useFeature("assetNews")?.enabled === true;
  const [expansion, setExpansion] = useState({ ledgerId, isExpanded: false });
  if (expansion.ledgerId !== ledgerId) {
    setExpansion({ ledgerId, isExpanded: false });
  }
  const isExpanded = expansion.ledgerId === ledgerId && expansion.isExpanded;
  const { currentData: about, isError } = useGetMarketAssetAboutQuery(
    { ledgerId: ledgerId ?? "", lang },
    { skip: !isEnabled || !ledgerId },
  );

  const visibleAbout = isEnabled && ledgerId && !isError ? about : null;
  const preview = visibleAbout?.description
    ? truncateDescription(visibleAbout.description, isExpanded)
    : undefined;
  const links = visibleAbout
    ? getAboutLinks(visibleAbout).map(link => ({
        ...link,
        label: t(`assetDetailAbout.links.${link.id}`),
      }))
    : [];

  const toggleKey = isExpanded ? "assetDetailAbout.showLess" : "assetDetailAbout.showMore";
  const toggleLabel = preview?.isTruncatable ? t(toggleKey) : undefined;

  const onToggleDescription = useCallback(() => {
    track("button_clicked", {
      button: isExpanded ? "about show less" : "about show more",
      page: TRACKING_PAGE,
      asset: ledgerId,
    });
    setExpansion(current => ({ ledgerId, isExpanded: !current.isExpanded }));
  }, [ledgerId, isExpanded]);

  const onOpenLink = useCallback(
    (id: AboutLinkId, url: string) => {
      track("button_clicked", { button: LINK_BUTTONS[id], page: TRACKING_PAGE, asset: ledgerId });
      openLink(url, {
        inApp: { enableBarCollapsing: true, showTitle: true, enableDefaultShareMenuItem: true },
      });
    },
    [ledgerId, openLink],
  );

  const isLoaded = isEnabled && Boolean(ledgerId) && (isError || about !== undefined);
  const hasDescription = Boolean(preview?.text);
  const hasLinks = links.length > 0;
  useEffect(() => {
    onContentChange?.({ isLoaded, hasDescription, hasLinks });
  }, [onContentChange, isLoaded, hasDescription, hasLinks]);

  return {
    title: t("assetDetailAbout.title"),
    description: preview?.text,
    toggleLabel,
    links,
    onToggleDescription,
    onOpenLink,
  };
}
