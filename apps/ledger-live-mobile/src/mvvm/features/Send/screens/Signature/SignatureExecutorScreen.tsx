import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import PreventNativeBack from "~/components/PreventNativeBack";
import { SigningLoader } from "./components/SignatureDeviceActionView/components/SigningLoader";
import { SignatureScreenView } from "./components/SignatureScreenView";
import { useSignatureViewModel } from "./hooks/useSignatureViewModel";

export function SignatureExecutorScreen() {
  const {
    account,
    transaction,
    request,
    deviceInitializationInput,
    signatureIntent,
    intentExtraProps,
    isSettlingTransfer,
    onExecutorStateChanged,
    onIntentJobStateChanged,
    onIntentJobComplete,
    onIntentJobError,
    onUserCancel,
  } = useSignatureViewModel();

  if (isSettlingTransfer) {
    return (
      <Box lx={{ flex: 1, backgroundColor: "canvas" }} testID="send-signature-step">
        <PreventNativeBack />
        <SigningLoader />
      </Box>
    );
  }

  if (!account || !transaction || !request || !deviceInitializationInput || !signatureIntent) {
    return null;
  }

  return (
    <SignatureScreenView
      deviceInitializationInput={deviceInitializationInput}
      signatureIntent={signatureIntent}
      intentExtraProps={intentExtraProps}
      onExecutorStateChanged={onExecutorStateChanged}
      onIntentJobStateChanged={onIntentJobStateChanged}
      onIntentJobComplete={onIntentJobComplete}
      onIntentJobError={onIntentJobError}
      onUserCancel={onUserCancel}
    />
  );
}
