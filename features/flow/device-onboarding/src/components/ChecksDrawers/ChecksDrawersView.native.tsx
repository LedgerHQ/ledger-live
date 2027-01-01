import React from "react";
import { BottomSheetHeader, BottomSheetView, Box } from "@ledgerhq/lumen-ui-rnative";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { DeviceActionContent } from "@features/platform-device-action-content";
import type { ChecksDrawersViewProps, ChecksInfoSheet as ChecksInfoSheetModel } from "./types";

type ChecksSheetProps = Readonly<{
  isOpen: boolean;
  onHeaderClosePressed?: () => void;
  onDismiss?: () => void;
  showCloseButton?: boolean;
  testID: string;
  children: React.ReactNode;
}>;

function ChecksSheet({
  isOpen,
  onHeaderClosePressed,
  onDismiss,
  showCloseButton,
  testID,
  children,
}: ChecksSheetProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      noCloseButton={!onHeaderClosePressed && !showCloseButton}
      onHeaderClosePressed={onHeaderClosePressed}
      onClose={onDismiss}
      preventBackdropClick
      enablePanDownToClose={false}
      enableDynamicSizing
      contentHasBottomSpace
      testID={testID}
    >
      <BottomSheetView style={{ paddingBottom: bottomInset + 24 }}>
        <BottomSheetHeader />
        <Box lx={{ paddingHorizontal: "s16" }}>{children}</Box>
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}

function ChecksInfoSheet({
  isOpen,
  onDismiss,
  onHeaderClosePressed,
  showCloseButton,
  testID,
  trackName,
  trackCategory,
  trackProps,
  preset,
  title,
  description,
  primaryCta,
  secondaryCta,
}: ChecksInfoSheetModel) {
  return (
    <ChecksSheet
      isOpen={isOpen}
      onDismiss={onDismiss}
      onHeaderClosePressed={onHeaderClosePressed}
      showCloseButton={showCloseButton}
      testID={testID}
    >
      {isOpen ? (
        <TrackScreen
          name={trackName}
          category={trackCategory}
          type="drawer"
          refreshSource={false}
          {...trackProps}
        />
      ) : null}
      <InfoState
        preset={preset}
        size="hug"
        title={title}
        description={description}
        primaryCta={primaryCta}
        secondaryCta={secondaryCta}
      />
    </ChecksSheet>
  );
}

export function ChecksDrawersView({
  testIds,
  allowSheet,
  firmwareUpdate,
  unsupportedUpdate,
  errorSheet,
  notGenuineSheet,
  allowSheetDevice,
  renderFirmwareUpdateAvailable,
  renderUnsupportedUpdate,
  copy,
}: ChecksDrawersViewProps) {
  return (
    <>
      {allowSheet ? (
        <ChecksSheet
          isOpen={allowSheet.isOpen}
          onHeaderClosePressed={allowSheet.onClose}
          testID={testIds.allowSheet}
        >
          <DeviceActionContent
            action="continue"
            deviceModelId={allowSheetDevice.actionModelId}
            deviceName={allowSheet.deviceName}
            title={copy.continueOnDeviceTitle}
            description={copy.continueOnDeviceDescription}
          />
        </ChecksSheet>
      ) : null}
      <ChecksInfoSheet key={errorSheet.testID} {...errorSheet} />
      {firmwareUpdate ? renderFirmwareUpdateAvailable(firmwareUpdate) : null}
      {unsupportedUpdate.mounted
        ? renderUnsupportedUpdate({
            isOpen: unsupportedUpdate.isOpen,
            isUsbRequired: unsupportedUpdate.isUsbRequired,
            productName: unsupportedUpdate.productName,
            osUpdate: unsupportedUpdate.osUpdate,
            onClose: unsupportedUpdate.onClose,
            onClosePressed: unsupportedUpdate.onClosePressed,
          })
        : null}
      <ChecksInfoSheet {...notGenuineSheet} />
    </>
  );
}
