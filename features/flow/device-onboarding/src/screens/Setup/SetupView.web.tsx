import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { DeviceActionContent } from "@features/platform-device-action-content";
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
  infoCard,
  suspendInfoSheet,
  reportsRecoveryKey,
}: SetupViewProps) {
  return (
    <div className="relative flex size-full flex-col bg-canvas" data-testid={setupTestIds.screen}>
      <div className="flex h-48 shrink-0 items-center justify-end px-16 pt-8">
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
      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center px-16">
        <DeviceActionContent
          action="continue"
          deviceModelId={actionModelId}
          deviceName={deviceName}
          title={title}
        />
      </div>
      <div className="absolute inset-x-0 bottom-64 mx-auto flex w-full max-w-[432px] flex-col gap-16 px-16">
        <SetupInfo
          card={infoCard}
          suspendSheets={suspendInfoSheet}
          reportsRecoveryKey={reportsRecoveryKey}
        />
        <SetupStepper {...stepper} />
      </div>
    </div>
  );
}
