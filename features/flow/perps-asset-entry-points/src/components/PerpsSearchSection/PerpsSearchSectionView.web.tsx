import React from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import {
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
} from "@ledgerhq/lumen-ui-react";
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
    <div className="flex flex-col gap-8" data-testid={PERPS_SEARCH_SECTION_TEST_IDS.section}>
      <Subheader>
        <SubheaderRow
          className="min-w-0 items-center gap-4"
          onClick={onOpenAll}
          data-testid={PERPS_SEARCH_SECTION_TEST_IDS.seeAll}
        >
          <SubheaderTitle>{title}</SubheaderTitle>
          <SubheaderShowMore />
        </SubheaderRow>
      </Subheader>
      <div className="-mx-8 flex flex-col">
        {items.map(function renderItem(item) {
          return (
            <ListItem
              key={item.id}
              density="compact"
              className="cursor-pointer"
              onClick={function openAsset() {
                onOpenAsset(item.id);
              }}
              data-testid={PERPS_SEARCH_SECTION_TEST_IDS.item(item.id)}
            >
              <ListItemLeading>
                <CryptoIcon ledgerId={item.id} ticker={item.ticker} size={ICON_SIZE} />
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
      </div>
    </div>
  );
}
