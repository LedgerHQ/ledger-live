import React from "react";
import { BottomSheetHeader, BottomSheetView, Box } from "@ledgerhq/lumen-ui-rnative";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { quitConfirmationTestIds } from "../../testIds";
import type { QuitConfirmationViewProps } from "./QuitConfirmation.types";

export function QuitConfirmationView({
  isOpen,
  title,
  description,
  restart,
  leaveLabel,
  continueLabel,
  screenTracking,
  onLeave,
  onContinue,
  onDismiss = onContinue,
}: QuitConfirmationViewProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onDismiss}
      enableDynamicSizing
      contentHasBottomSpace
      testID={quitConfirmationTestIds.sheet}
    >
      <BottomSheetView style={{ paddingBottom: bottomInset + 24 }}>
        {isOpen && screenTracking ? (
          <TrackScreen {...screenTracking} refreshSource={false} />
        ) : null}
        <BottomSheetHeader />
        <Box lx={{ paddingHorizontal: "s16" }}>
          <InfoState
            preset="info"
            size="hug"
            title={title}
            description={`${description}\n${restart}`}
            primaryCta={{
              label: leaveLabel,
              onPress: onLeave,
              testID: quitConfirmationTestIds.leave,
            }}
            secondaryCta={{
              label: continueLabel,
              onPress: onContinue,
              testID: quitConfirmationTestIds.continue,
            }}
          />
        </Box>
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}
