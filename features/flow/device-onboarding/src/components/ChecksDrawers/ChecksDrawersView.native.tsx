import React from "react";
import { BottomSheetHeader, BottomSheetView, Box } from "@ledgerhq/lumen-ui-rnative";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState, type InfoStateCta } from "@shared/ui-info-state";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { DeviceActionContent } from "@features/platform-device-action-content";
import type { DrawerTracking } from "./useChecksDrawers";
import type { ChecksDrawersViewProps } from "./types";

type ChecksSheetProps = Readonly<{
  isOpen: boolean;
  onHeaderClosePressed?: () => void;
  onDismiss?: () => void;
  showCloseButton?: boolean;
  testID: string;
  children: React.ReactNode;
}>;

type ChecksInfoSheetProps = DrawerTracking &
  Readonly<{
    isOpen: boolean;
    onDismiss?: () => void;
    onHeaderClosePressed?: () => void;
    showCloseButton?: boolean;
    testID: string;
    preset: "info" | "error";
    title: React.ReactNode;
    description?: React.ReactNode;
    primaryCta: InfoStateCta;
    secondaryCta?: InfoStateCta;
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
}: ChecksInfoSheetProps) {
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
  errorDrawer,
  notGenuineDrawer,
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
      {errorDrawer.kind === "declined" ? (
        <ChecksInfoSheet
          isOpen={errorDrawer.isOpen}
          onDismiss={errorDrawer.onClose}
          testID={testIds.declinedSheet}
          {...errorDrawer.tracking}
          preset="info"
          title={copy.declinedTitle}
          primaryCta={{
            label: copy.close,
            onPress: errorDrawer.onCancel,
          }}
          secondaryCta={{
            label: copy.retry,
            onPress: errorDrawer.onRetry,
          }}
        />
      ) : null}
      {errorDrawer.kind === "network" ? (
        <ChecksInfoSheet
          isOpen={errorDrawer.isOpen}
          onDismiss={errorDrawer.onClose}
          testID={testIds.networkSheet}
          {...errorDrawer.tracking}
          preset="error"
          title={copy.networkTitle}
          description={copy.networkDescription}
          primaryCta={{
            label: copy.contactSupport,
            onPress: errorDrawer.onContactSupport,
          }}
          secondaryCta={{
            label: copy.close,
            onPress: errorDrawer.onCancel,
          }}
        />
      ) : null}
      {errorDrawer.kind === "unknown" ? (
        <ChecksInfoSheet
          isOpen={errorDrawer.isOpen}
          onDismiss={errorDrawer.onClose}
          testID={testIds.unknownSheet}
          {...errorDrawer.tracking}
          preset="error"
          title={copy.unknownTitle}
          description={copy.unknownDescription}
          primaryCta={{
            label: copy.retryCta,
            onPress: errorDrawer.onRetry,
          }}
          secondaryCta={
            errorDrawer.onSkip
              ? {
                  label: copy.skipUpdate,
                  onPress: errorDrawer.onSkip,
                }
              : {
                  label: copy.cancelSetup,
                  onPress: errorDrawer.onCancel,
                }
          }
        />
      ) : null}
      {errorDrawer.kind === "provider" ? (
        <ChecksInfoSheet
          isOpen={errorDrawer.isOpen}
          onDismiss={errorDrawer.onClose}
          testID={testIds.providerSheet}
          {...errorDrawer.tracking}
          preset="error"
          title={copy.providerTitle}
          description={copy.providerDescription}
          primaryCta={{
            label: copy.goToSettings,
            onPress: errorDrawer.onGoToSettings,
          }}
          secondaryCta={{
            label: copy.cancelSetup,
            onPress: errorDrawer.onCancel,
          }}
        />
      ) : null}
      {firmwareUpdate ? renderFirmwareUpdateAvailable(firmwareUpdate) : null}
      {unsupportedUpdate.mounted
        ? renderUnsupportedUpdate({
            isOpen: unsupportedUpdate.isOpen,
            isUsbRequired: unsupportedUpdate.isUsbRequired,
            productName: unsupportedUpdate.productName,
            onClose: unsupportedUpdate.onClose,
            onClosePressed: unsupportedUpdate.onClosePressed,
          })
        : null}
      <ChecksInfoSheet
        isOpen={notGenuineDrawer.isOpen}
        onDismiss={notGenuineDrawer.onClose}
        onHeaderClosePressed={notGenuineDrawer.onClosePressed}
        showCloseButton
        testID={testIds.notGenuineSheet}
        {...notGenuineDrawer.tracking}
        preset="info"
        title={copy.notGenuineTitle}
        description={copy.notGenuineDescription}
        primaryCta={{
          label: copy.notGenuineSupport,
          onPress: notGenuineDrawer.onContactSupport,
        }}
      />
    </>
  );
}
