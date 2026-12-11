import { useCallback, useState } from "react";
import { useGetMarketAssetAboutQuery } from "@domain/api-market-asset-about";
import { useFeature } from "@features/platform-feature-flags";
import { useI18n, useTranslation } from "@shared/i18n";
import { useOpenLink } from "@shared/linking";
import { getAboutLinks } from "./logic/getAboutLinks";
import { truncateDescription } from "./logic/truncateDescription";
import type { AssetDetailAboutProps } from "./AssetDetailAbout.types";
import type { AssetDetailAboutViewProps } from "./AssetDetailAboutView.types";

export function useAssetDetailAboutViewModel({
  ledgerId,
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

  const onToggleDescription = useCallback(
    () => setExpansion(current => ({ ledgerId, isExpanded: !current.isExpanded })),
    [ledgerId],
  );

  return {
    title: t("assetDetailAbout.title"),
    description: preview?.text,
    toggleLabel,
    links,
    onToggleDescription,
    onOpenLink: openLink,
  };
}
