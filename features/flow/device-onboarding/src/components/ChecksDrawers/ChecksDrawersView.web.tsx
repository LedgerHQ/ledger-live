import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { ChecksDialog } from "./ChecksDialog";
import type { ChecksDrawersViewProps, ChecksInfoSheet as ChecksInfoSheetModel } from "./types";

function ChecksInfoDialog({
  dismissible,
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
}: ChecksInfoSheetModel & Readonly<{ dismissible: boolean }>) {
  return (
    <ChecksDialog
      isOpen={isOpen}
      ariaLabel={title}
      testID={testID}
      dismissible={dismissible}
      showCloseButton={dismissible || showCloseButton === true}
      onDismiss={onDismiss}
      onHeaderClosePressed={onHeaderClosePressed}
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
    </ChecksDialog>
  );
}

export function ChecksDrawersView({
  testIds,
  dismissible = true,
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
        <ChecksDialog
          isOpen={allowSheet.isOpen}
          ariaLabel={copy.continueOnDeviceTitle}
          testID={testIds.allowSheet}
          dismissible={dismissible}
          showCloseButton
          onHeaderClosePressed={allowSheet.onClose}
        >
          <DeviceActionContent
            action="continue"
            deviceModelId={allowSheetDevice.actionModelId}
            deviceName={allowSheet.deviceName}
            title={copy.continueOnDeviceTitle}
            description={copy.continueOnDeviceDescription}
          />
        </ChecksDialog>
      ) : null}
      <ChecksInfoDialog key={errorSheet.testID} dismissible={dismissible} {...errorSheet} />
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
      <ChecksInfoDialog dismissible={dismissible} {...notGenuineSheet} />
    </>
  );
}
