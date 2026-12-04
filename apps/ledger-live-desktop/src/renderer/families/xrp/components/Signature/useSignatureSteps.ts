import { useCallback, useMemo, useRef, useState } from "react";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { createIntent, type ExecutorState, type Intent } from "@features/platform-device-intent";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import type { SignatureRequest } from "@ledgerhq/live-common/flows/send/hooks/useSendFlowSignatureCore";
import { toBroadcastError } from "@ledgerhq/live-common/flows/send/presentBroadcastError";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import type { SignTransactionIntentWithResultJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/xrp/types";
import type { Account, Operation, SignedOperation } from "@ledgerhq/types-live";
import { track, trackPage } from "@shared/analytics";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
} from "LLD/components/DeviceIntentExecutor";
import { signTransactionIntentLWDDefinition } from "LLD/features/Send/screens/Signature/intents/signTransactionIntent/intentLWDDefinition";
import type { SignatureExtraProps } from "LLD/features/Send/screens/Signature/intents/signTransactionIntent/types";
import { useDispatch } from "LLD/hooks/redux";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";

type Phase = "idle" | "sign" | "broadcasting" | "success" | "error";

type ExecutorInput = Readonly<{
  intent: Intent<
    SignTransactionIntentWithResultJobState,
    SignatureRequest,
    SignatureExtraProps,
    SignedOperation
  >;
  deviceInitializationInput: InitializationInput;
}>;

type Failure = Readonly<{ error: Error; isSigned: boolean }>;

const SIGNATURE_EXTRA_PROPS: SignatureExtraProps = {
  sponsoredTransfer: false,
  onDeviceConfirmationShown: () => {},
};

type Props = Readonly<{
  action: "add" | "edit" | "delete";
  account: Account;
  token: TokenCurrency;
  transaction: Transaction | null | undefined;
  status: TransactionStatus;
}>;

const COMPLETED_EVENTS = {
  add: "token_added",
  edit: "token_edited",
  delete: "token_removed",
} as const;

function toError(rejection: unknown): Error {
  return rejection instanceof Error ? rejection : new Error(String(rejection));
}

export function useSignatureSteps({ action, account, token, transaction, status }: Props) {
  const dispatch = useDispatch();
  const [phase, setPhase] = useState<Phase>("idle");
  const [executorInput, setExecutorInput] = useState<ExecutorInput>();
  const [failure, setFailure] = useState<Failure>();
  const [operation, setOperation] = useState<Operation>();
  const signedOperationRef = useRef<SignedOperation | undefined>(undefined);
  const trackedErrorsRef = useRef(new Set<string>());

  const analyticsProperties = useMemo(
    () => ({
      flow: "xrp_token",
      action,
      currency: account.currency.ticker,
      currency_id: account.currency.id,
      asset: token.ticker,
      token_type: token.tokenType,
    }),
    [account.currency.ticker, account.currency.id, action, token.ticker, token.tokenType],
  );

  const trackError = useCallback(
    (step: "SIGNATURE" | "BROADCAST", error: Error) => {
      const key = `${step}:${error.name}`;
      if (trackedErrorsRef.current.has(key)) return;

      trackedErrorsRef.current.add(key);
      track("error_displayed", {
        ...analyticsProperties,
        step,
        message_id: error.name,
        message_type: "error",
      });
    },
    [analyticsProperties],
  );

  const broadcast = useBroadcast({ account, transaction, parentAccount: undefined });

  const showError = useCallback((next: Failure) => {
    setExecutorInput(undefined);
    setFailure(next);
    setPhase("error");
  }, []);

  const onStart = useCallback(() => {
    if (!transaction) return;

    setPhase("sign");
    buildDeviceInitializationInput({ appRequest: { account }, flow: FlowName.manageAssets })
      .then(deviceInitializationInput => {
        const request: SignatureRequest = {
          account,
          transaction,
          status,
          parentAccount: undefined,
        };
        const intent = createIntent(signTransactionIntentLWDDefinition, request, {
          onResult: signedOperation => {
            signedOperationRef.current = signedOperation;
          },
        });
        setExecutorInput({ intent, deviceInitializationInput });
      })
      .catch(error => {
        const signError = toError(error);
        trackError("SIGNATURE", signError);
        showError({ error: signError, isSigned: false });
      });
  }, [account, showError, status, trackError, transaction]);

  const onIntentJobComplete = useCallback(() => {
    const signedOperation = signedOperationRef.current;
    if (!signedOperation) return;

    signedOperationRef.current = undefined;
    setExecutorInput(undefined);
    setPhase("broadcasting");
    broadcast(signedOperation)
      .then(broadcasted => {
        dispatch(
          updateAccountWithUpdater(account.id, storedAccount => {
            return addPendingOperation(storedAccount, broadcasted);
          }),
        );
        setOperation(broadcasted);
        setPhase("success");
        track(COMPLETED_EVENTS[action], { ...analyticsProperties, page: "step success" });
      })
      .catch(error => {
        const broadcastError = toBroadcastError(error);
        trackError("BROADCAST", broadcastError);
        showError({ error: broadcastError, isSigned: true });
      });
  }, [account, action, analyticsProperties, broadcast, dispatch, showError, trackError]);

  const onIntentJobStateChanged = useCallback(
    (jobState: SignTransactionIntentWithResultJobState) => {
      switch (jobState.type) {
        case "device-signature-requested":
          trackPage({ category: "XRP token - step device review", props: analyticsProperties });
          return;
        case "cancelled":
          trackPage({ category: "XRP token - action rejected", props: analyticsProperties });
          return;
        case "error":
          trackError("SIGNATURE", jobState.error);
          return;
        case "device-signature-granted":
          track("button_clicked", {
            ...analyticsProperties,
            button: "confirm on device",
            page: "step signature",
          });
      }
    },
    [analyticsProperties, trackError],
  );

  const onExecutorStateChanged = useCallback(
    (executorState: ExecutorState) => {
      if (executorState.type === "deviceDisconnected") onIntentJobComplete();
    },
    [onIntentJobComplete],
  );

  const onReset = useCallback(() => {
    signedOperationRef.current = undefined;
    setExecutorInput(undefined);
    setFailure(undefined);
    setPhase("idle");
  }, []);

  return {
    phase,
    executorInput,
    failure,
    operation,
    onStart,
    onReset,
    onIntentJobComplete,
    onIntentJobStateChanged,
    onExecutorStateChanged,
    extraProps: SIGNATURE_EXTRA_PROPS,
    analyticsProperties,
  };
}

export type SignatureStepsViewModel = ReturnType<typeof useSignatureSteps>;
