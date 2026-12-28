import React, { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { DialogHeader } from "@ledgerhq/lumen-ui-react";
import {
  OverrideDeviceIntentExecutorHeader,
  useDeviceIntentTracking,
} from "@ledgerhq/live-dmk-shared/react";
import { trackDrawerCloseButtonClicked } from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { SPONSORED_SIGNATURE_COUNT } from "../../../constants";
import type { SponsoredSignatureStep } from "../../../types";

type SponsoredStepDialogHeaderProps = Readonly<{
  step: SponsoredSignatureStep;
}>;

export function SponsoredStepDialogHeader({ step }: SponsoredStepDialogHeaderProps) {
  return (
    <OverrideDeviceIntentExecutorHeader>
      <StepHeader step={step} />
    </OverrideDeviceIntentExecutorHeader>
  );
}

function StepHeader({ step }: SponsoredStepDialogHeaderProps) {
  const { t } = useTranslation();
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();
  const isDeviceBlocked = useDeviceBlocked();
  const trackClose = useCallback(() => {
    trackDrawerCloseButtonClicked({ sourceFlow, extraProperties: analyticsProperties });
  }, [sourceFlow, analyticsProperties]);

  return (
    <DialogHeader
      density="compact"
      title={t("newSendFlow.stepRange", {
        currentStep: step,
        totalSteps: SPONSORED_SIGNATURE_COUNT,
      })}
      onClose={isDeviceBlocked ? undefined : trackClose}
      className="!mb-0 !px-0"
      data-testid="send-sponsored-step-header"
    />
  );
}
