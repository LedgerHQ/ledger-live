import React from "react";
import { InfoState } from "@shared/ui-info-state";
import type { SignTransactionIntentWithResultJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import { SignTransactionIntentComponentLWM } from "LLM/features/Send/screens/Signature/intents/signTransactionIntent/componentLWM";
import type { SignatureExtraProps } from "LLM/features/Send/screens/Signature/intents/signTransactionIntent/types";
import ModalLock from "~/components/ModalLock";
import PreventNativeBack from "~/components/PreventNativeBack";
import TranslatedError from "~/components/TranslatedError";
import { useTranslation } from "~/context/Locale";

type Props = Readonly<{
  jobState: SignTransactionIntentWithResultJobState | undefined;
  extraProps: SignatureExtraProps;
  onClose: () => void;
}>;

const DEVICE_SIGNATURE_STEPS: ReadonlySet<string> = new Set([
  "pending",
  "device-signature-requested",
  "device-streaming",
  "device-signature-granted",
]);

export function SwapApprovalSignComponentLWM({ jobState, extraProps, onClose }: Props) {
  const { t } = useTranslation();

  if (jobState?.type !== "error") {
    const signature = (
      <SignTransactionIntentComponentLWM
        jobState={jobState}
        extraProps={extraProps}
        onClose={onClose}
      />
    );
    if (!jobState || !DEVICE_SIGNATURE_STEPS.has(jobState.type)) return signature;
    return (
      <>
        <ModalLock />
        <PreventNativeBack />
        {signature}
      </>
    );
  }

  return (
    <InfoState
      preset="error"
      size="hug"
      title={<TranslatedError error={jobState.error} field="title" />}
      description={<TranslatedError error={jobState.error} field="description" />}
      primaryCta={{
        label: t("common.retry"),
        onPress: jobState.retry,
        testID: "agent-intent-approval-sign-retry",
      }}
      secondaryCta={{ label: t("common.close"), onPress: onClose }}
      testID="agent-intent-approval-sign-error"
    />
  );
}
