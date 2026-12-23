import React from "react";
import { Button } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { PickerContent } from "./components/PickerContent/PickerContent";
import { AVATAR_SELECTION_PAGE } from "./constants";
import { useSheetDismissal } from "./useSheetDismissal";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

export function AvatarPickerView({
  isOpen,
  applyLabel,
  onClose,
  onApply,
  ...content
}: AvatarPickerViewProps) {
  const isReady = content.status === "ready";
  const { closeWhileRequested, onOpened, onModalHide } = useSheetDismissal({ isOpen, onClose });

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={closeWhileRequested}
      onOpened={onOpened}
      onModalHide={onModalHide}
      enableDynamicSizing
      maxDynamicContentSize="fullWithOffset"
      enablePanDownToClose
      footer={
        <Button
          appearance="base"
          size="lg"
          isFull
          disabled={!isReady}
          onPress={onApply}
          testID="avatar-picker-apply"
        >
          {applyLabel}
        </Button>
      }
      testID="avatar-picker-sheet"
    >
      {isOpen && <TrackScreen name={AVATAR_SELECTION_PAGE} />}
      <PickerContent {...content} />
    </QueuedBottomSheet>
  );
}
