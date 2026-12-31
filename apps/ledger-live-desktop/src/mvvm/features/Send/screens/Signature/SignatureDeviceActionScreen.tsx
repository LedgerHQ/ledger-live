import React from "react";
import { useTranslation } from "react-i18next";
import { DialogBody } from "@ledgerhq/lumen-ui-react";
import type { SignedOperation } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import DeviceAction from "~/renderer/components/DeviceAction";
import { SimplifiedTransactionConfirm } from "./components/SimplifiedTransactionConfirm";
import { useSignatureViewModel } from "./hooks/useSignatureViewModel";
import { LockedDevicePrompt } from "./components/LockedDevicePrompt";
import { PendingState } from "./components/PendingState";

const Result = (
  props:
    | {
        signedOperation: SignedOperation | undefined | null;
        device: Device;
      }
    | {
        transactionSignError: Error;
      },
) => {
  if (!("signedOperation" in props)) {
    return null;
  }
  // Show pending state after signature during broadcast
  return <PendingState messageKey="send.steps.confirmation.pending.title" />;
};

export const SignatureDeviceActionScreen = () => {
  const {
    account,
    transaction,
    action,
    request,
    onDeviceActionResult,
    finishWithError,
    onLockedDeviceShown,
    onDeviceConfirmationShown,
    isSponsoredTransfer,
    isSettlingTransfer,
    deviceName,
  } = useSignatureViewModel();
  const { t } = useTranslation();

  if (isSettlingTransfer) {
    return (
      <DialogBody className="py-16">
        <div className="-mt-12 mb-24" data-testid="send-signature-step">
          <PendingState messageKey="send.steps.confirmation.pending.title" />
        </div>
      </DialogBody>
    );
  }

  if (!account || !transaction || !request) {
    return null;
  }

  return (
    <DialogBody className="py-16">
      <div className="-mt-12 mb-24" data-testid="send-signature-step">
        <DeviceAction
          action={action}
          request={request}
          Result={Result}
          onResult={onDeviceActionResult}
          onError={finishWithError}
          analyticsPropertyFlow="send"
          renderLockedDevice={({ device, onRetry }) => {
            if (!device) return null;
            return (
              <LockedDevicePrompt
                deviceModelId={device.modelId}
                onRetry={onRetry}
                onShown={onLockedDeviceShown}
              />
            );
          }}
          renderDeviceSignatureRequested={({ device }) => (
            <SimplifiedTransactionConfirm
              device={device}
              deviceName={isSponsoredTransfer ? deviceName : undefined}
              title={
                isSponsoredTransfer ? t("newSendFlow.sponsoredTransferSignature.title") : undefined
              }
              onShown={onDeviceConfirmationShown}
            />
          )}
        />
      </div>
    </DialogBody>
  );
};
