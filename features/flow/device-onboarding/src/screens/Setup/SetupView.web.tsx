import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { ChecksDrawers } from "../../components/ChecksDrawers/ChecksDrawers";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { ReconnectSheet } from "../../components/ReconnectSheet/ReconnectSheet";
import { TopGlow } from "../../components/TopGlow/TopGlow";
import { setupTestIds } from "../../testIds";
import { SetupInfo } from "./components/SetupInfo/SetupInfo";
import { SetupStepper } from "./components/SetupStepper/SetupStepper";
import { UpdateOfferSheets } from "./components/UpdateOfferSheets/UpdateOfferSheets";
import type { SetupViewProps } from "./types";

export function SetupView({
  actionModelId,
  productName,
  deviceName,
  title,
  stepper,
  closeLabel,
  startLabel,
  onStart,
  supportLabel,
  onContactSupport,
  onAskLeave,
  unsupportedUpdate,
  errorDrawer,
  notGenuineDrawer,
  infoCard,
  suspendSheets,
  suspendInfoSheet,
  reportsRecoveryKey,
  connection,
  updateOffer,
}: SetupViewProps) {
  return (
    <div
      className="relative isolate flex size-full flex-col bg-canvas"
      data-testid={setupTestIds.screen}
    >
      <TopGlow testID={setupTestIds.glow} />
      <div className="flex-1 basis-0">
        <DeviceOnboardingCloseBar
          label={closeLabel}
          testID={setupTestIds.close}
          onPress={onAskLeave}
        />
      </div>
      <div className="flex shrink-0 flex-col items-center px-16">
        <DeviceActionContent
          action="continue"
          deviceModelId={actionModelId}
          deviceName={deviceName}
          title={title}
        />
      </div>
      <div className="flex flex-1 basis-0 flex-col justify-end pb-64">
        <div className="mx-auto flex w-full max-w-[432px] flex-col gap-16 px-16">
          {startLabel && onStart ? (
            <Button
              appearance="base"
              size="lg"
              isFull
              data-testid={setupTestIds.start}
              onClick={onStart}
            >
              {startLabel}
            </Button>
          ) : null}
          {supportLabel && onContactSupport ? (
            <Button
              appearance="base"
              size="lg"
              isFull
              data-testid={setupTestIds.contactSupport}
              onClick={onContactSupport}
            >
              {supportLabel}
            </Button>
          ) : null}
          <SetupInfo
            card={infoCard}
            suspendSheets={suspendInfoSheet}
            reportsRecoveryKey={reportsRecoveryKey}
          />
          <SetupStepper {...stepper} />
        </div>
      </div>
      <ChecksDrawers
        testIds={setupTestIds}
        dismissible={false}
        unsupportedUpdate={unsupportedUpdate}
        errorDrawer={errorDrawer}
        notGenuineDrawer={notGenuineDrawer}
      />
      <ReconnectSheet
        connection={connection}
        productName={productName}
        suspendSheets={suspendSheets}
        onQuit={onAskLeave}
      />
      <UpdateOfferSheets {...updateOffer} />
    </div>
  );
}
