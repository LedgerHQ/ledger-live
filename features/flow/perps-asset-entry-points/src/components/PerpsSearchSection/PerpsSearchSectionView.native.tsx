import React from "react";
import Icon from "@ledgerhq/crypto-icons/native";
import {
  Box,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Subheader,
  SubheaderRow,
  SubheaderShowMore,
  SubheaderTitle,
  Tag,
} from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import { PERPS_SEARCH_SECTION_TEST_IDS } from "../../internals";
import type { PerpsSearchSectionViewProps } from "./PerpsSearchSectionView.types";

const ICON_SIZE = 24;

export function PerpsSearchSectionView({
  title,
  items,
  onOpenAll,
  onOpenAsset,
}: PerpsSearchSectionViewProps) {
  return (
    <Box lx={sectionStyle} testID={PERPS_SEARCH_SECTION_TEST_IDS.section}>
      <Subheader>
        <SubheaderRow
          onPress={onOpenAll}
          accessibilityRole="button"
          testID={PERPS_SEARCH_SECTION_TEST_IDS.seeAll}
        >
          <SubheaderTitle>{title}</SubheaderTitle>
          <SubheaderShowMore />
        </SubheaderRow>
      </Subheader>
      <Box>
        {items.map(function renderItem(item) {
          return (
            <ListItem
              key={item.id}
              density="compact"
              lx={rowStyle}
              onPress={function openAsset() {
                onOpenAsset(item.id);
              }}
              testID={PERPS_SEARCH_SECTION_TEST_IDS.item(item.id)}
            >
              <ListItemLeading>
                <Icon ledgerId={item.id} ticker={item.ticker} size={ICON_SIZE} />
                <ListItemContent>
                  <ListItemTitle>{item.ticker}</ListItemTitle>
                </ListItemContent>
              </ListItemLeading>
              <ListItemTrailing>
                <Tag appearance="gray" size="sm" label={item.leverageLabel} />
              </ListItemTrailing>
            </ListItem>
          );
        })}
      </Box>
    </Box>
  );
}

const sectionStyle: LumenViewStyle = { gap: "s4" };
const rowStyle: LumenViewStyle = { marginHorizontal: "-s8" };
