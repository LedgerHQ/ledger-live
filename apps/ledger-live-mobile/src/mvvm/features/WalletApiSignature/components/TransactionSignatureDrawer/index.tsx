import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import { FeeSelectionStep } from "../FeeSelectionStep";
import { HighFeeConfirmationSheet } from "../HighFeeConfirmation";
import { useTransactionSignatureDrawerViewModel } from "./useTransactionSignatureDrawerViewModel";
import type { WalletApiDeviceIntentSignRequest } from "./types";

export type { WalletApiDeviceIntentSignRequest } from "./types";

type Props = {
  request: WalletApiDeviceIntentSignRequest;
  /** Dismiss the drawer (clears the pending request in the webview host). */
  onClose: () => void;
};

const deviceConnectionParams = { acceptedDeviceModelIds: [] };

function TransactionSignatureDrawer({ request, onClose }: Props) {
  const {
    sourceFlow,
    feeStep,
    highFeeStep,
    isDeviceStep,
    analyticsProperties,
    intentComponentExtraProps,
    deviceInitializationInput,
    signatureIntent,
    onIntentJobStateChanged,
    onIntentJobComplete,
    onIntentJobError,
    onExecutorStateChanged,
    onUserCancel,
  } = useTransactionSignatureDrawerViewModel({ request, onClose });

  const isDeviceStepReady = isDeviceStep && !!deviceInitializationInput && !!signatureIntent;

  if (!feeStep && !highFeeStep && !isDeviceStepReady) {
    return null;
  }

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      testID="wallet-api-signature-step"
    >
      {feeStep ? <FeeSelectionStep {...feeStep} /> : null}
      {highFeeStep ? <HighFeeConfirmationSheet {...highFeeStep} /> : null}
      {isDeviceStepReady ? (
        <DeviceIntentExecutor
          enabled
          sourceFlow={sourceFlow}
          analyticsProperties={analyticsProperties}
          deviceConnectionParams={deviceConnectionParams}
          deviceInitializationInput={deviceInitializationInput}
          intent={signatureIntent}
          intentComponentExtraProps={intentComponentExtraProps}
          onExecutorStateChanged={onExecutorStateChanged}
          onIntentJobStateChanged={onIntentJobStateChanged}
          onIntentJobComplete={onIntentJobComplete}
          onIntentJobError={onIntentJobError}
          cancelIntentRequestId={undefined}
          onUserCancel={onUserCancel}
        />
      ) : null}
    </View>
  );
}

export default memo(TransactionSignatureDrawer);
