import { track } from "@shared/analytics";
import React, { useEffect } from "react";
import { View } from "react-native";
import type { ExecutorState } from "@features/platform-device-intent";
import {
  DeviceIntentExecutor,
  type InitializationInput,
} from "LLM/components/DeviceIntentExecutor";
import type {
  SignTransactionIntent,
  SignTransactionIntentJobState,
} from "@ledgerhq/live-common/intents/signTransactionIntent";
import { usePageNameFromRoute } from "~/analytics";
import { useSendFlowTrackingProperties } from "../../../../hooks/useSendFlowTrackingProperties";
import type { SignatureExtraProps } from "../../intents/signTransactionIntent/types";

const deviceConnectionParams = { acceptedDeviceModelIds: [] };

type SignatureScreenViewProps = Readonly<{
  deviceInitializationInput: InitializationInput;
  signatureIntent: SignTransactionIntent<SignatureExtraProps>;
  intentExtraProps: SignatureExtraProps;
  onExecutorStateChanged: (executorState: ExecutorState) => void;
  onIntentJobStateChanged: (jobState: SignTransactionIntentJobState) => void;
  onIntentJobComplete: () => void;
  onIntentJobError: (error: unknown) => void;
  onUserCancel: () => void;
}>;

export function SignatureScreenView({
  deviceInitializationInput,
  signatureIntent,
  intentExtraProps,
  onExecutorStateChanged,
  onIntentJobStateChanged,
  onIntentJobComplete,
  onIntentJobError,
  onUserCancel,
}: SignatureScreenViewProps) {
  const trackingProperties = useSendFlowTrackingProperties();

  const page = usePageNameFromRoute();

  useEffect(() => {
    track("send_modal", {
      ...trackingProperties,
      name: "step review device",
      page,
      flow: "send",
    });
  }, [page, trackingProperties]);

  return (
    <View style={{ flex: 1 }} testID="send-signature-step">
      <DeviceIntentExecutor
        enabled
        sourceFlow="send"
        deviceConnectionParams={deviceConnectionParams}
        deviceInitializationInput={deviceInitializationInput}
        intent={signatureIntent}
        intentComponentExtraProps={intentExtraProps}
        onExecutorStateChanged={onExecutorStateChanged}
        onIntentJobStateChanged={onIntentJobStateChanged}
        onIntentJobComplete={onIntentJobComplete}
        onIntentJobError={onIntentJobError}
        cancelIntentRequestId={undefined}
        onUserCancel={onUserCancel}
      />
    </View>
  );
}
