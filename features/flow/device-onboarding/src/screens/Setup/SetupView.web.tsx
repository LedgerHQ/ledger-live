import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { ChecksDrawers } from "../../components/ChecksDrawers/ChecksDrawers";
import { ReconnectSheet } from "../../components/ReconnectSheet/ReconnectSheet";
import { setupTestIds } from "../../testIds";
import { SetupInfo } from "./components/SetupInfo/SetupInfo";
import { SetupStepper } from "./components/SetupStepper/SetupStepper";
import type { SetupViewProps } from "./types";

export function SetupView({
  actionModelId,
  deviceName,
  title,
  stepper,
  closeLabel,
  onAskLeave,
  unsupportedUpdate,
  errorDrawer,
  notGenuineDrawer,
  infoCard,
  suspendInfoSheet,
  reportsRecoveryKey,
  connection,
  onCloseReconnection,
  productName,
  suspendSheets,
}: SetupViewProps) {
  return (
    <div className="flex size-full flex-col bg-canvas" data-testid={setupTestIds.screen}>
      <div className="flex-1 basis-0">
        <div className="flex h-48 items-center justify-end px-16 pt-8">
          {onAskLeave ? (
            <IconButton
              appearance="no-background"
              size="md"
              icon={Close}
              aria-label={closeLabel}
              data-testid={setupTestIds.close}
              onClick={onAskLeave}
            />
          ) : null}
        </div>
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
        onQuit={onCloseReconnection}
      />
    </div>
  );
}
