import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { setupTestIds } from "../../testIds";
import { SetupStepper } from "./components/SetupStepper/SetupStepper";
import type { SetupViewProps } from "./types";

export function SetupView({
  actionModelId,
  deviceName,
  title,
  stepper,
  closeLabel,
  onAskLeave,
}: SetupViewProps) {
  return (
    <div className="flex size-full flex-col bg-canvas" data-testid={setupTestIds.screen}>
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
      <div className="flex flex-1 flex-col items-center justify-center px-16">
        <DeviceActionContent
          action="continue"
          deviceModelId={actionModelId}
          deviceName={deviceName}
          title={title}
        />
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col gap-16 p-16 pb-24">
        <SetupStepper {...stepper} />
      </div>
    </div>
  );
}
