import React from "react";
import { ScrollView } from "react-native";
import {
  Box,
  Button,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { Globe } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AssetDetailAboutViewProps } from "./AssetDetailAboutView.types";

const PAGE_GUTTER = 16;

export function AssetDetailAboutView({
  title,
  description,
  toggleLabel,
  links,
  onToggleDescription,
  onOpenLink,
}: AssetDetailAboutViewProps) {
  if (!description && links.length === 0) return null;

  return (
    <Box lx={{ gap: "s16" }} testID="asset-detail-about">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{title}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      {description ? (
        <Text typography="body3" lx={{ color: "muted" }}>
          {`${description} `}
          {toggleLabel ? (
            <Text
              typography="body3"
              lx={{ color: "active" }}
              onPress={onToggleDescription}
              accessibilityRole="button"
            >
              {toggleLabel}
            </Text>
          ) : null}
        </Text>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -PAGE_GUTTER }}
        contentContainerStyle={{ paddingHorizontal: PAGE_GUTTER }}
        testID="asset-detail-about-links"
      >
        <Box lx={{ flexDirection: "row", gap: "s8" }}>
          {links.map(link => (
            <Button
              key={link.id}
              appearance="transparent"
              size="sm"
              icon={Globe}
              onPress={() => onOpenLink(link.id, link.url)}
              testID={`asset-detail-about-link-${link.id}`}
            >
              {link.label}
            </Button>
          ))}
        </Box>
      </ScrollView>
    </Box>
  );
}
