import React from "react";
import { BottomSheetHeader } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { AllocationList } from "./components/AllocationList";
import type { DetailedAllocationViewProps } from "./types";

export function DetailedAllocationView({
  isOpen,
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
  onBack,
  onClose,
  onModalHide,
}: DetailedAllocationViewProps) {
  return (
    <QueuedBottomSheet
      testID="detailed-allocation-sheet"
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      onModalHide={onModalHide}
      hasBackButton={isOthersPageOpen}
      onBack={onBack}
      snapPoints="full"
      enableHandlePanningGesture={false}
    >
      <BottomSheetHeader spacing density="compact" title={title} />
      <AllocationList
        title={title}
        rows={rows}
        segments={segments}
        assetsCount={assetsCount}
        hideNetwork={hideNetwork}
        activeId={activeId}
        centers={centers}
        isOthersPageOpen={isOthersPageOpen}
        othersRows={othersRows}
        onActiveIdChange={onActiveIdChange}
        onRowPress={onRowPress}
        onOthersRowPress={onOthersRowPress}
      />
      {isOpen ? <TrackScreen category="Analytics" name="Allocation" /> : null}
    </QueuedBottomSheet>
  );
}
