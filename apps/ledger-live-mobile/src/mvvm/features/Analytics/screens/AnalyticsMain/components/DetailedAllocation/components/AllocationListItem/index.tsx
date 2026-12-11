import React, { memo, useCallback } from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Spot,
} from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import { CoinStacked } from "@ledgerhq/lumen-ui-rnative/symbols";
import CurrencyIcon from "~/components/CurrencyIcon";
import type { AllocationRow } from "../../types";

type AllocationListItemProps = Readonly<{
  row: AllocationRow;
  isDimmed: boolean;
  hideNetwork: boolean;
  onPress: (row: AllocationRow) => void;
}>;

export const AllocationListItem = memo(function AllocationListItem({
  row,
  isDimmed,
  hideNetwork,
  onPress,
}: AllocationListItemProps) {
  const { id, name, currency, percentLabel, description, formattedCountervalue } = row;
  const handlePress = useCallback(() => onPress(row), [onPress, row]);

  return (
    <ListItem
      lx={isDimmed ? DIMMED_LIST_ITEM : LIST_ITEM}
      onPress={handlePress}
      testID={`detailed-allocation-row-${id}`}
    >
      <ListItemLeading>
        {currency ? (
          <CurrencyIcon currency={currency} size={48} hideNetwork={hideNetwork} />
        ) : (
          <Spot icon={CoinStacked} size={48} />
        )}
        <ListItemContent>
          <ListItemTitle numberOfLines={1}>{name}</ListItemTitle>
          <ListItemDescription numberOfLines={1}>{description}</ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing>
        <ListItemContent lx={TRAILING_CONTENT}>
          <ListItemTitle>{formattedCountervalue}</ListItemTitle>
          <ListItemDescription>{percentLabel}</ListItemDescription>
        </ListItemContent>
      </ListItemTrailing>
    </ListItem>
  );
});

const DIMMED_OPACITY = 0.4;

const LIST_ITEM: LumenViewStyle = { marginHorizontal: "-s8" };

const DIMMED_LIST_ITEM: LumenViewStyle = { ...LIST_ITEM, opacity: DIMMED_OPACITY };

const TRAILING_CONTENT: LumenViewStyle = { alignItems: "flex-end" };
