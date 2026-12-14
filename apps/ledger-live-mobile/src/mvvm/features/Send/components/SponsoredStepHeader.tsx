import React from "react";
import { BottomSheetHeader } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import { useTranslation } from "~/context/Locale";

const SPONSORED_SIGNATURE_COUNT = 2;

export type SponsoredSignatureStep = 1 | 2;

type SponsoredStepHeaderProps = Readonly<{
  step: SponsoredSignatureStep;
}>;

export function SponsoredStepHeader({ step }: SponsoredStepHeaderProps) {
  const { t } = useTranslation();

  return (
    <OverrideDeviceIntentExecutorHeader>
      <BottomSheetHeader
        density="compact"
        title={t("send.stepperHeader.stepRange", {
          currentStep: step,
          totalSteps: SPONSORED_SIGNATURE_COUNT,
        })}
      />
    </OverrideDeviceIntentExecutorHeader>
  );
}
