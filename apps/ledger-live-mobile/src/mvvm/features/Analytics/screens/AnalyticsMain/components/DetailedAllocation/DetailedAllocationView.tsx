import React, { useCallback } from "react";
import type { ListRenderItemInfo } from "react-native";
import { BottomSheetFlatList, BottomSheetHeader } from "@ledgerhq/lumen-ui-rnative";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { TrackScreen } from "@shared/analytics-react";
import { QueuedBottomSheet, useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import { AllocationDonut } from "./components/AllocationDonut";
import { AllocationListItem } from "./components/AllocationListItem";
import type { AllocationRow, DetailedAllocationViewProps } from "./types";

export function DetailedAllocationView({
  isOpen,
  title,
  rows,
  segments,
  assetsCount,
  hideNetwork,
  activeId,
  centers,
  onActiveIdChange,
  onRowPress,
  onClose,
}: DetailedAllocationViewProps) {
  const bottomInset = useBottomSheetBottomInset();
  const listStyles = useStyleSheet(
    theme => ({ content: { paddingBottom: bottomInset + theme.spacings.s24 } }),
    [bottomInset],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<AllocationRow>) => (
      <AllocationListItem
        row={item}
        isDimmed={activeId !== null && activeId !== item.id}
        hideNetwork={hideNetwork}
        onPress={onRowPress}
      />
    ),
    [activeId, hideNetwork, onRowPress],
  );

  const keyExtractor = useCallback((item: AllocationRow) => item.id, []);

  return (
    <QueuedBottomSheet
      testID="detailed-allocation-sheet"
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      snapPoints="full"
      enableHandlePanningGesture={false}
    >
      <BottomSheetHeader spacing density="compact" title={title} />
      <BottomSheetFlatList
        data={rows}
        extraData={activeId}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={listStyles.content}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <AllocationDonut
            segments={segments}
            assetsCount={assetsCount}
            activeId={activeId}
            centers={centers}
            accessibilityLabel={title}
            onActiveIdChange={onActiveIdChange}
          />
        }
      />
      {isOpen ? <TrackScreen category="Analytics" name="Allocation" /> : null}
    </QueuedBottomSheet>
  );
}
