import { trackPage } from "@shared/analytics";
import React, { useEffect } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { getSendFlowTrackingProperties } from "LLM/features/Send/utils/tracking";
import { useExitReadOnlyModeOnDeviceConnected } from "~/hooks/useExitReadOnlyModeOnDeviceConnected";
import type { RecipientType } from "../../../../../utils/contactTracking";
import { SimplifiedTransactionConfirm } from "../../SimplifiedTransactionConfirm";
import { SignatureCancelledState } from "./SignatureCancelledState";
import { SignatureErrorState } from "./SignatureErrorState";
import { SigningLoader } from "./SigningLoader";

type SignatureDeviceActionViewModel = ReturnType<
  typeof import("../../../hooks/useSignatureDeviceActionViewModel").useSignatureDeviceActionViewModel
>;

type SigningBodyProps = Readonly<{
  device: Device;
  action: SignatureDeviceActionViewModel["action"];
  request: NonNullable<SignatureDeviceActionViewModel["request"]>;
  onResult: SignatureDeviceActionViewModel["onDeviceActionResultCompleted"];
  onError: SignatureDeviceActionViewModel["onSignatureError"];
  onClose: () => void;
  trackingProperties: ReturnType<typeof getSendFlowTrackingProperties>;
  recipientType: RecipientType | null;
}>;

export function SigningBody({
  device,
  action,
  request,
  onResult,
  onError,
  onClose,
  trackingProperties,
  recipientType,
}: SigningBodyProps) {
  const status = action.useHook(device, request);
  const payload = action.mapResult(status);
  const signedOperation =
    payload && "signedOperation" in payload ? payload.signedOperation : undefined;

  // A signature or an opened app means the device is in use. A rejected or failed signature does not.
  useExitReadOnlyModeOnDeviceConnected({
    device,
    deviceInfo: status.deviceInfo,
    isSuccess: Boolean(signedOperation) || Boolean(status.opened),
    readOnlyModeExitSource: "device_connection",
  });

  useEffect(() => {
    if (signedOperation) {
      onResult({ signedOperation, device });
    }
  }, [signedOperation, device, onResult]);

  const signError = status.transactionSignError ?? status.error ?? undefined;
  const isUserRefused =
    signError?.name === "UserRefusedOnDevice" || signError?.name === "TransactionRefusedOnDevice";

  useEffect(() => {
    if (!isUserRefused) {
      return;
    }
    void trackPage({
      category: "Modal send - action rejected",
      props: {
        ...trackingProperties,
        recipientType,
      },
    });
  }, [isUserRefused, recipientType, trackingProperties]);

  useEffect(() => {
    if (signError) onError(signError);
  }, [onError, signError]);

  if (signError) {
    return isUserRefused ? (
      <SignatureCancelledState onClose={onClose} onRetry={status.onRetry} />
    ) : (
      <SignatureErrorState error={signError} onClose={onClose} onRetry={status.onRetry} />
    );
  }

  // Broadcasting after signature, or the device confirmation is displayed on-device.
  if (signedOperation) {
    return <SigningLoader />;
  }

  if (status.deviceSignatureRequested) {
    return <SimplifiedTransactionConfirm deviceModelId={device.modelId} />;
  }

  // Connecting, opening the app or streaming the transaction to the device.
  return <SigningLoader />;
}
