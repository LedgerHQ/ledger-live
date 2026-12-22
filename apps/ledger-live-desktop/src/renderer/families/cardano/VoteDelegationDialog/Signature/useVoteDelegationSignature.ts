import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createIntent, type ExecutorState, type Intent } from "@features/platform-device-intent";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import type {
  CardanoAccount,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/cardano/types";
import type { SignatureRequest } from "@ledgerhq/live-common/flows/send/hooks/useSendFlowSignatureCore";
import { toBroadcastError } from "@ledgerhq/live-common/flows/send/presentBroadcastError";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import type { SignTransactionIntentWithResultJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { track, trackPage } from "@shared/analytics";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
} from "LLD/components/DeviceIntentExecutor";
import { useInitializerActions } from "LLD/components/DeviceIntentExecutor/ContextInitializer/hooks/useInitializerActions";
import { useDispatch } from "LLD/hooks/redux";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { getVoteProperties } from "../../governanceAnalytics";
import type { PredefinedVoteTarget } from "../types";
import { voteDelegationIntentLWDDefinition } from "./intentLWDDefinition";
import type { VoteDelegationIntentExtraProps } from "./types";

type SigningRequest = Readonly<{
  account: CardanoAccount;
  transaction: Transaction;
  status: TransactionStatus;
}>;

type ExecutorInput = Readonly<{
  intent: Intent<
    SignTransactionIntentWithResultJobState,
    SignatureRequest,
    VoteDelegationIntentExtraProps,
    SignedOperation
  >;
  deviceInitializationInput: InitializationInput;
}>;

type State =
  | Readonly<{ phase: "review" }>
  | Readonly<{ phase: "sign"; executorInput: ExecutorInput }>
  | Readonly<{ phase: "broadcasting" }>
  | Readonly<{ phase: "success"; operation: Operation }>
  | Readonly<{ phase: "error"; error: Error; signedOperation?: SignedOperation }>;

type Params = Readonly<{
  account: CardanoAccount;
  voteTarget: PredefinedVoteTarget;
  onClose: () => void;
}>;

const REVIEW: State = { phase: "review" };

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

export function useVoteDelegationSignature({ account, voteTarget, onClose }: Params) {
  const dispatch = useDispatch();
  const { openMyLedger } = useInitializerActions();
  const [state, setState] = useState<State>(REVIEW);
  const signedOperationRef = useRef<SignedOperation | null>(null);
  const analyticsProperties = useMemo(() => getVoteProperties(voteTarget), [voteTarget]);
  const broadcast = useBroadcast({ account });

  const trackError = useCallback(
    (step: "SIGNATURE" | "BROADCAST", error: Error) =>
      track("error_displayed", { ...analyticsProperties, step, message_id: error.name }),
    [analyticsProperties],
  );

  const start = useCallback(
    async ({ account: signingAccount, transaction, status }: SigningRequest) => {
      signedOperationRef.current = null;
      try {
        const deviceInitializationInput = await buildDeviceInitializationInput({
          appRequest: { account: signingAccount },
          flow: FlowName.staking,
        });
        const request: SignatureRequest = {
          account: signingAccount,
          parentAccount: undefined,
          transaction,
          status,
        };
        const intent = createIntent(voteDelegationIntentLWDDefinition, request, {
          onResult: signedOperation => {
            signedOperationRef.current = signedOperation;
          },
        });
        setState({ phase: "sign", executorInput: { intent, deviceInitializationInput } });
      } catch (error) {
        const signError = toError(error);
        trackError("SIGNATURE", signError);
        setState({ phase: "error", error: signError });
      }
    },
    [trackError],
  );

  const showSuccess = useCallback(
    (operation: Operation) => {
      track("vote_delegation_completed", analyticsProperties);
      setState({ phase: "success", operation });
    },
    [analyticsProperties],
  );

  const submit = useCallback(
    async (signedOperation: SignedOperation) => {
      setState({ phase: "broadcasting" });
      try {
        const operation = await broadcast(signedOperation);
        dispatch(
          updateAccountWithUpdater(operation.accountId, stored =>
            addPendingOperation(stored, operation),
          ),
        );
        showSuccess(operation);
      } catch (error) {
        const broadcastError = toBroadcastError(error);
        trackError("BROADCAST", broadcastError);
        setState({ phase: "error", error: broadcastError, signedOperation });
      }
    },
    [broadcast, dispatch, showSuccess, trackError],
  );

  const onIntentJobComplete = useCallback(() => {
    const signedOperation = signedOperationRef.current;
    if (!signedOperation) return;
    signedOperationRef.current = null;
    void submit(signedOperation);
  }, [submit]);

  const onExecutorStateChanged = useCallback(
    (executorState: ExecutorState) => {
      if (executorState.type === "deviceDisconnected") onIntentJobComplete();
    },
    [onIntentJobComplete],
  );

  const onIntentJobStateChanged = useCallback(
    (jobState: SignTransactionIntentWithResultJobState) => {
      if (jobState.type === "error") trackError("SIGNATURE", jobState.error);
      if (jobState.type === "cancelled") {
        trackPage({ category: "Vote delegation", name: "Refused", props: analyticsProperties });
      }
    },
    [analyticsProperties, trackError],
  );

  const onUserCancel = useCallback(() => {
    if (!signedOperationRef.current) setState(REVIEW);
  }, []);

  /** A new signature could become a second vote, so a signed transaction is sent again as is. */
  const onRetry = useCallback(() => {
    if (state.phase === "error" && state.signedOperation) void submit(state.signedOperation);
    else setState(REVIEW);
  }, [state, submit]);

  const extraProps = useMemo<VoteDelegationIntentExtraProps>(
    () => ({
      sponsoredTransfer: false,
      onDeviceConfirmationShown: () => {},
      onOpenMyLedger: () => {
        onClose();
        openMyLedger(account.currency.managerAppName);
      },
    }),
    [account.currency.managerAppName, onClose, openMyLedger],
  );

  const sentHash = state.phase === "error" ? state.signedOperation?.operation.hash : undefined;
  const sentOperation = sentHash
    ? account.operations.find(({ hash }) => hash === sentHash)
    : undefined;
  useEffect(() => {
    if (sentOperation) showSuccess(sentOperation);
  }, [sentOperation, showSuccess]);

  return {
    ...state,
    accountId: account.id,
    analyticsProperties,
    extraProps,
    start,
    onRetry,
    onUserCancel,
    onIntentJobComplete,
    onIntentJobStateChanged,
    onExecutorStateChanged,
  };
}

export type VoteDelegationSignatureViewModel = ReturnType<typeof useVoteDelegationSignature>;
