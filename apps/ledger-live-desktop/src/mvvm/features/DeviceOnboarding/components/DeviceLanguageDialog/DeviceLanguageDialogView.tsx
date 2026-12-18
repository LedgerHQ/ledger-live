import React from "react";
import { Button, DialogBody, DialogFooter, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { InformationFill } from "@ledgerhq/lumen-ui-react/symbols";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { FunnelDialog } from "@features/flow-device-onboarding/web";
import ChangeDeviceLanguageAction from "~/renderer/components/ChangeDeviceLanguageAction";
import type { DeviceLanguageDialogViewProps } from "./types";

export const deviceLanguageDialogTestIds = {
  dialog: "device-onboarding-language-dialog",
  change: "device-onboarding-language-change",
  dontChange: "device-onboarding-language-dont-change",
  close: "device-onboarding-language-close",
} as const;

export function DeviceLanguageDialogView({
  device,
  step,
  deviceLanguage,
  canDismiss,
  title,
  description,
  changeLabel,
  dontChangeLabel,
  closeLabel,
  onChange,
  onClose,
  onInstalled,
  onInstallError,
}: DeviceLanguageDialogViewProps) {
  return (
    <FunnelDialog
      isOpen
      onClose={onClose}
      ariaLabel={title}
      dismissible={canDismiss}
      testID={deviceLanguageDialogTestIds.dialog}
    >
      <DialogBackgroundToneProvider>
        {canDismiss ? <DialogHeader density="compact" onClose={onClose} /> : null}
        {step === "offer" ? (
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
        ) : (
          <>
            <DialogBody className="flex flex-col px-24 pb-24">
              <ChangeDeviceLanguageAction
                device={device}
                language={deviceLanguage}
                onSuccess={onInstalled}
                onError={onInstallError}
              />
            </DialogBody>
            {step === "installed" ? (
              <DialogFooter className="p-24">
                <Button
                  appearance="base"
                  size="lg"
                  isFull
                  onClick={onClose}
                  data-testid={deviceLanguageDialogTestIds.close}
                >
                  {closeLabel}
                </Button>
              </DialogFooter>
            ) : null}
          </>
        )}
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
