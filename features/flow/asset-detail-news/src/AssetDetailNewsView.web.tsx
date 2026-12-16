import React from "react";
import {
  MediaBanner,
  MediaBannerDescription,
  MediaBannerTitle,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
import { HorizontalScroll } from "@shared/ui-horizontal-scroll/web";
import type { AssetDetailNewsViewProps } from "./AssetDetailNewsView.types";

export function AssetDetailNewsView({
  title,
  cards,
  onOpenNews,
  onPreviousNews,
  onNextNews,
}: AssetDetailNewsViewProps) {
  if (cards.length === 0) return null;

  const list = (
    <div className="flex w-max gap-8">
      {cards.map((card, index) => (
        <MediaBanner
          key={card.url}
          imageUrl={card.imageUrl ?? ""}
          onClick={() => onOpenNews(card.url, index + 1)}
          className="w-[343px] shrink-0 cursor-pointer"
          data-testid="asset-detail-news-card"
        >
          <MediaBannerTitle>{`${card.source} · ${card.publishedAgo}`}</MediaBannerTitle>
          <MediaBannerDescription>{card.title}</MediaBannerDescription>
        </MediaBanner>
      ))}
    </div>
  );

  return (
    <section className="flex flex-col gap-16" data-testid="asset-detail-news">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{title}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <HorizontalScroll onScrollLeft={onPreviousNews} onScrollRight={onNextNews}>
        {list}
      </HorizontalScroll>
    </section>
  );
}
