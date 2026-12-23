import React from "react";
import { Button, DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { InformationFill } from "@ledgerhq/lumen-ui-react/symbols";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { FunnelDialog } from "@features/flow-device-onboarding/web";
import { DeviceIntentExecutor } from "LLD/components/DeviceIntentExecutor";
import type {
  InstallLanguageIntentExtraProps,
  InstallLanguageIntentInput,
  InstallLanguageJobState,
} from "./installLanguageIntent";
import type { DeviceLanguageDialogViewProps } from "./types";

export const deviceLanguageDialogTestIds = {
  dialog: "device-onboarding-language-dialog",
  change: "device-onboarding-language-change",
  dontChange: "device-onboarding-language-dont-change",
  close: "device-onboarding-language-close",
} as const;

export function DeviceLanguageDialogView({
  step,
  title,
  description,
  changeLabel,
  dontChangeLabel,
  onChange,
  onClose,
  executor,
}: DeviceLanguageDialogViewProps) {
  if (step === "installing") {
    return (
      <DeviceIntentExecutor<
        InstallLanguageJobState,
        InstallLanguageIntentInput,
        InstallLanguageIntentExtraProps
      >
        enabled
        sourceFlow="onboarding"
        deviceConnectionParams={executor.deviceConnectionParams}
        deviceInitializationInput={executor.deviceInitializationInput}
        intent={executor.intent}
        intentComponentExtraProps={executor.extraProps}
        onUserCancel={onClose}
      />
    );
  }

  return (
    <FunnelDialog
      isOpen
      onClose={onClose}
      ariaLabel={title}
      dismissible
      testID={deviceLanguageDialogTestIds.dialog}
    >
      <DialogBackgroundToneProvider>
        <DialogHeader density="compact" onClose={onClose} />
        <DialogBody>
          <InfoState
            preset="spot"
            spotProps={{ icon: InformationFill }}
            backgroundTone="info"
            size="hug"
            title={title}
            description={description}
            content={
              <div className="flex flex-col gap-16">
                <Button
                  appearance="base"
                  size="lg"
                  isFull
                  onClick={onChange}
                  data-testid={deviceLanguageDialogTestIds.change}
                >
                  {changeLabel}
                </Button>
                <Button
                  appearance="gray"
                  size="lg"
                  isFull
                  onClick={onClose}
                  data-testid={deviceLanguageDialogTestIds.dontChange}
                >
                  {dontChangeLabel}
                </Button>
              </div>
            }
          />
        </DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
