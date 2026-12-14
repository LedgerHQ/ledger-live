import React, { memo, useCallback } from "react";
import type { ListRenderItemInfo } from "react-native";
import { BottomSheetFlatList } from "@ledgerhq/lumen-ui-rnative";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import { AllocationDonut } from "../AllocationDonut";
import { AllocationListItem } from "../AllocationListItem";
import type { AllocationRow, DetailedAllocationViewModelResult } from "../../types";

type AllocationListProps = Pick<
  DetailedAllocationViewModelResult,
  | "title"
  | "rows"
  | "segments"
  | "assetsCount"
  | "hideNetwork"
  | "activeId"
  | "centers"
  | "isOthersPageOpen"
  | "othersRows"
  | "onActiveIdChange"
  | "onRowPress"
  | "onOthersRowPress"
>;

export const AllocationList = memo(function AllocationList({
  title,
  rows,
  segments,
  assetsCount,
  hideNetwork,
  activeId,
  centers,
  isOthersPageOpen,
  othersRows,
  onActiveIdChange,
  onRowPress,
  onOthersRowPress,
}: AllocationListProps) {
  const bottomInset = useBottomSheetBottomInset();
  const listStyles = useStyleSheet(
    theme => ({ content: { paddingBottom: bottomInset + theme.spacings.s24 } }),
    [bottomInset],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<AllocationRow>) => (
      <AllocationListItem
        row={item}
        isDimmed={!isOthersPageOpen && activeId !== null && activeId !== item.id}
        hideNetwork={hideNetwork}
        onPress={isOthersPageOpen ? onOthersRowPress : onRowPress}
      />
    ),
    [isOthersPageOpen, activeId, hideNetwork, onRowPress, onOthersRowPress],
  );

  const keyExtractor = useCallback((item: AllocationRow) => item.id, []);

  return (
    <BottomSheetFlatList
      key={isOthersPageOpen ? "others" : "allocation"}
      data={isOthersPageOpen ? othersRows : rows}
      extraData={`${isOthersPageOpen}-${activeId}`}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      contentContainerStyle={listStyles.content}
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        isOthersPageOpen ? null : (
          <AllocationDonut
            segments={segments}
            assetsCount={assetsCount}
            activeId={activeId}
            centers={centers}
            accessibilityLabel={title}
            onActiveIdChange={onActiveIdChange}
          />
        )
      }
    />
  );
});
