import React from "react";
import { useTranslation } from "react-i18next";
import { SyncOneAccountOnMount } from "@ledgerhq/live-common/bridge/react/index";
import type { SignatureRequest } from "@ledgerhq/live-common/flows/send/hooks/useSendFlowSignatureCore";
import type { SignTransactionIntentWithResultJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import type { SignedOperation } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import { DeviceIntentExecutor } from "LLD/components/DeviceIntentExecutor";
import { SignatureBroadcastPending } from "LLD/features/Send/screens/Signature/components/SignatureBroadcastPending";
import TranslatedError from "~/renderer/components/TranslatedError";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import { setDrawer } from "~/renderer/drawers/Provider";
import { StepScreen } from "../components/StepScreen";
import type { VoteDelegationIntentExtraProps } from "./types";
import type { VoteDelegationSignatureViewModel } from "./useVoteDelegationSignature";

const DEVICE_CONNECTION_PARAMS = { acceptedDeviceModelIds: [] };

type Props = Readonly<{
  signature: VoteDelegationSignatureViewModel;
  onClose: () => void;
}>;

export function VoteDelegationSignature({ signature, onClose }: Props) {
  const { t } = useTranslation();
  const { accountId, analyticsProperties } = signature;
  const syncAccount = (
    <SyncOneAccountOnMount
      reason="transaction-flow-confirmation"
      priority={10}
      accountId={accountId}
    />
  );

  switch (signature.phase) {
    case "review":
      return null;
    case "sign":
      return (
        <DeviceIntentExecutor<
          SignTransactionIntentWithResultJobState,
          SignatureRequest,
          VoteDelegationIntentExtraProps,
          SignedOperation
        >
          enabled
          sourceFlow="governance"
          analyticsProperties={analyticsProperties}
          deviceConnectionParams={DEVICE_CONNECTION_PARAMS}
          deviceInitializationInput={signature.executorInput.deviceInitializationInput}
          intent={signature.executorInput.intent}
          intentComponentExtraProps={signature.extraProps}
          onIntentJobStateChanged={signature.onIntentJobStateChanged}
          onIntentJobComplete={signature.onIntentJobComplete}
          onExecutorStateChanged={signature.onExecutorStateChanged}
          cancelIntentRequestId={undefined}
          onUserCancel={signature.onUserCancel}
        />
      );
    case "broadcasting":
      return (
        <StepScreen onClose={onClose}>
          <SignatureBroadcastPending />
        </StepScreen>
      );
    case "success": {
      const { operation } = signature;
      const onViewDetails = () => {
        onClose();
        setDrawer(OperationDetails, { operationId: operation.id, accountId });
      };

      return (
        <StepScreen onClose={onClose}>
          <TrackScreen category="Vote delegation" name="Success" {...analyticsProperties} />
          {syncAccount}
          <InfoState
            preset="success"
            size="hug"
            title={t("cardano.voteDelegation.flow.success.title")}
            description={t("cardano.voteDelegation.flow.success.description")}
            primaryCta={{ label: t("common.close"), onPress: onClose }}
            secondaryCta={{
              label: t("cardano.voteDelegation.flow.success.viewDetails"),
              onPress: onViewDetails,
            }}
            testID="cardano-vote-success"
          />
        </StepScreen>
      );
    }
    case "error": {
      const { error, signedOperation } = signature;

      return (
        <StepScreen onClose={onClose}>
          <TrackScreen category="Vote delegation" name="Error" {...analyticsProperties} />
          {signedOperation ? syncAccount : null}
          <InfoState
            preset="error"
            size="hug"
            title={<TranslatedError error={error} field="title" />}
            description={
              signedOperation ? (
                t("cardano.voteDelegation.flow.broadcastError")
              ) : (
                <TranslatedError error={error} field="description" />
              )
            }
            primaryCta={{ label: t("common.tryAgain"), onPress: signature.onRetry }}
            secondaryCta={{ label: t("common.close"), onPress: onClose }}
            testID="cardano-vote-error"
          />
        </StepScreen>
      );
    }
  }
}
