import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Account, AccountLike, Operation, SignedOperation } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { getMainAccount } from "../../../account/index";
import { sendFeatures } from "../../../bridge/descriptor/send/features";
import type { Transaction, TransactionStatus } from "../../../coin-modules/transaction-types";
import { presentBroadcastError } from "../presentBroadcastError";
import { saveRecentSendRecipient } from "../utils";
import { SEND_FLOW_COMPLETION, type SendFlowCompletion } from "../types";

export type SignatureDeviceActionResult =
  | { signedOperation: SignedOperation | undefined | null; device: unknown }
  | { transactionSignError: Error };

export type SignatureRequest = Readonly<{
  tokenCurrency?: TokenCurrency | null | undefined;
  parentAccount: Account | null | undefined;
  account: AccountLike;
  transaction: Transaction;
  status?: TransactionStatus;
}>;

/** The transfer a rent was paid for: it's checked against that payment before it's signed. */
export type RentedTransferSignature = Readonly<{
  paymentTxId: string | null;
  /** Already signed and sent: it's settled through `broadcast` instead of being signed again. */
  sentOperation: SignedOperation | null;
}>;

export type UseSendFlowSignatureCoreParams = Readonly<{
  account: AccountLike | null;
  parentAccount: Account | null;
  transaction: Transaction | null;
  status: TransactionStatus;
  currency: CryptoOrTokenCurrency | null;
  /** Broadcasts a signed operation and resolves with the optimistic operation. */
  broadcast: (signedOperation: SignedOperation) => Promise<Operation>;
  operation: Readonly<{
    onTransactionError: (error: Error) => void;
    onSigned: () => void;
    onOperationBroadcasted: (operation: Operation) => void;
  }>;
  statusActions: Readonly<{
    resetStatus: () => void;
    setError: () => void;
    setSuccess: () => void;
  }>;
  /**
   * Advances the flow once signature resolves; the outcome lets platforms branch success vs failure.
   * `error` is set only on FAILURE.
   */
  onFinish: (completion: SendFlowCompletion, error?: Error) => void;
  /** Persists the optimistic operation as pending on the (main) account, app-side. */
  registerPendingOperation: (mainAccount: Account, operation: Operation) => void;
  /** Optional ENS name from the flow recipient state (fallback: transaction.recipientDomain). */
  recipientEnsName?: string | null;
  rentedTransfer?: RentedTransferSignature | null;
}>;

export type UseSendFlowSignatureCoreResult = Readonly<{
  request: SignatureRequest | null;
  finishWithError: (error: Error) => void;
  finishWithSuccess: (operation: Operation) => void;
  onDeviceActionResult: (result: SignatureDeviceActionResult) => void;
}>;

/**
 * Platform-agnostic Send flow signature logic shared by desktop and mobile.
 *
 * It builds the device-action request, handles the signature result (broadcast,
 * success/failure resolution) and guarantees the flow only finishes once per set
 * of inputs. The platform layer injects the side-effects that differ across apps
 * (broadcast, redux pending-operation persistence, navigation, status actions).
 */
export function useSendFlowSignatureCore({
  account,
  parentAccount,
  transaction,
  status,
  currency,
  broadcast,
  operation,
  statusActions,
  onFinish,
  registerPendingOperation,
  recipientEnsName,
  rentedTransfer = null,
}: UseSendFlowSignatureCoreParams): UseSendFlowSignatureCoreResult {
  const hasFinishedRef = useRef(false);
  // Monotonically-increasing id identifying the current set of signature inputs.
  // Async broadcast handlers capture it to ignore results from a superseded run.
  const runIdRef = useRef(0);

  // Accounts are compared by id: a background sync hands down a new account object with the same
  // id. Treating that refresh as new inputs drops the in-flight broadcast's outcome, and the flow
  // never leaves its broadcasting state.
  const accountId = account?.id;
  const parentAccountId = parentAccount?.id;
  // A rent's transfer is fixed by its payment, and settling one sent before can outlast a sync.
  const runTransaction = rentedTransfer ? null : transaction;
  const runStatus = rentedTransfer ? null : status;
  const depsRef = useRef({ accountId, parentAccountId, runTransaction, runStatus });
  if (
    depsRef.current.accountId !== accountId ||
    depsRef.current.parentAccountId !== parentAccountId ||
    depsRef.current.runTransaction !== runTransaction ||
    depsRef.current.runStatus !== runStatus
  ) {
    hasFinishedRef.current = false;
    runIdRef.current += 1;
    depsRef.current = { accountId, parentAccountId, runTransaction, runStatus };
  }

  const request = useMemo<SignatureRequest | null>(() => {
    if (!account || !transaction || rentedTransfer?.sentOperation) {
      return null;
    }

    const tokenCurrency =
      (account && account.type === "TokenAccount" && account.token) || undefined;

    return {
      tokenCurrency,
      parentAccount,
      account,
      // An unknown payment has no rent to check the transfer against, so the bridge refuses it.
      transaction: rentedTransfer
        ? { ...transaction, sponsoredPaymentTxId: rentedTransfer.paymentTxId ?? "" }
        : transaction,
      status,
    };
  }, [account, parentAccount, transaction, status, rentedTransfer]);

  const finishWithError = useCallback(
    (error: Error) => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;
      operation.onTransactionError(error);

      const shouldResetStatus =
        currency == null || sendFeatures.isUserRefusedTransactionError(currency, error);

      if (shouldResetStatus) {
        statusActions.resetStatus();
      } else {
        statusActions.setError();
      }

      onFinish(SEND_FLOW_COMPLETION.FAILURE, error);
    },
    [currency, operation, statusActions, onFinish],
  );

  const finishWithSuccess = useCallback(
    (op: Operation) => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;

      if (account) {
        const mainAccount = getMainAccount(account, parentAccount ?? undefined);
        registerPendingOperation(mainAccount, op);

        if (transaction) {
          saveRecentSendRecipient(account, parentAccount, transaction, recipientEnsName);
        }
      }

      operation.onOperationBroadcasted(op);
      statusActions.setSuccess();
      onFinish(SEND_FLOW_COMPLETION.SUCCESS);
    },
    [
      account,
      parentAccount,
      transaction,
      recipientEnsName,
      operation,
      statusActions,
      onFinish,
      registerPendingOperation,
    ],
  );

  const onDeviceActionResult = useCallback(
    (result: SignatureDeviceActionResult) => {
      if ("transactionSignError" in result) {
        finishWithError(result.transactionSignError);
        return;
      }

      const signedOperation = result.signedOperation;
      if (!signedOperation) {
        finishWithError(new Error("Missing signed operation"));
        return;
      }

      const runId = runIdRef.current;
      operation.onSigned();
      broadcast(signedOperation)
        .then(broadcastedOperation => {
          // Ignore results from a superseded run (inputs changed mid-broadcast).
          if (runIdRef.current !== runId) return;
          finishWithSuccess(broadcastedOperation);
        })
        .catch(error => {
          try {
            if (runIdRef.current !== runId) return;
            finishWithError(presentBroadcastError(error, account, parentAccount));
          } catch (e) {
            console.error("Unhandled error during broadcast error handling", e);
          }
        });
    },
    [account, broadcast, finishWithError, finishWithSuccess, operation, parentAccount],
  );

  const sentOperation = rentedTransfer?.sentOperation ?? null;
  const settledOperationRef = useRef<SignedOperation | null>(null);
  useEffect(() => {
    if (!sentOperation || settledOperationRef.current === sentOperation) return;
    settledOperationRef.current = sentOperation;
    onDeviceActionResult({ signedOperation: sentOperation, device: {} });
  }, [sentOperation, onDeviceActionResult]);

  return { request, finishWithError, finishWithSuccess, onDeviceActionResult };
}
