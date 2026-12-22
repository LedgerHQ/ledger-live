import React from "react";
import { ScrollView } from "react-native";
import {
  Box,
  MediaBanner,
  MediaBannerDescription,
  MediaBannerTitle,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";
import type { AssetDetailNewsViewProps } from "./AssetDetailNewsView.types";

const CARD_WIDTH = 343;
const PAGE_GUTTER = 16;

export function AssetDetailNewsView({ title, cards, onOpenNews }: AssetDetailNewsViewProps) {
  if (cards.length === 0) return null;

  return (
    <Box lx={{ gap: "s16" }} testID="asset-detail-news">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{title}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -PAGE_GUTTER }}
        contentContainerStyle={{ paddingHorizontal: PAGE_GUTTER }}
        testID="asset-detail-news-cards"
      >
        <Box lx={{ flexDirection: "row", gap: "s8" }}>
          {cards.map((card, index) => (
            <MediaBanner
              key={card.url}
              imageUrl={card.imageUrl ?? ""}
              onPress={() => onOpenNews(card.url, index + 1)}
              accessibilityRole="link"
              testID="asset-detail-news-card"
              style={{ width: CARD_WIDTH }}
            >
              <MediaBannerTitle>{`${card.source} · ${card.publishedAgo}`}</MediaBannerTitle>
              <MediaBannerDescription>{card.title}</MediaBannerDescription>
            </MediaBanner>
          ))}
        </Box>
      </ScrollView>
    </Box>
  );
}
