import { useCallback, useMemo, useRef, useState } from "react";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { getAccountCurrency, getMainAccount } from "@ledgerhq/live-common/account/index";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { getSendUiConfig } from "@ledgerhq/live-common/flows/send/uiConfig";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { dependenciesToAppRequests } from "@ledgerhq/live-common/hw/actions/app";
import type {
  SignTransactionIntentInput,
  SignTransactionIntentJobState,
} from "@ledgerhq/live-common/intents/signTransactionIntent";
import { WC_ID } from "@ledgerhq/live-common/wallet-api/constants";
import { prepareSignTransaction } from "@ledgerhq/live-common/wallet-api/logic/signTransaction";
import type { DeviceIntentTrackingProperties } from "@ledgerhq/live-dmk-shared";
import type { AccountLike, SignedOperation } from "@ledgerhq/types-live";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { createIntent } from "@features/platform-device-intent";
import {
  getSignatureSourceFlow,
  useDeviceIntentSignRequest,
  type UseDeviceIntentSignRequestResult,
} from "@features/platform-wallet-api-sign";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
  type SourceFlow,
} from "LLM/components/DeviceIntentExecutor";
import { useDeviceIntentFeeSelectionEnabled } from "../../hooks/useDeviceIntentSignEnabled";
import type { FeeSelectionStepProps } from "../FeeSelectionStep";
import type { HighFeeConfirmationSheetProps } from "../HighFeeConfirmation";
import { signTransactionIntentPlatformDefinition } from "./intentDefinition";
import type {
  SignTransactionIntentComponentExtraProps,
  WalletApiDeviceIntentSignRequest,
} from "./types";

type SignatureStep = "fees" | "highFee" | "device";

type Props = Readonly<{
  request: WalletApiDeviceIntentSignRequest;
  onClose: () => void;
}>;

export type TransactionSignatureDrawerViewModel = UseDeviceIntentSignRequestResult<
  SignTransactionIntentJobState,
  SignTransactionIntentInput,
  SignTransactionIntentComponentExtraProps,
  SignedOperation,
  InitializationInput
> &
  Readonly<{
    sourceFlow: SourceFlow;
    feeStep: FeeSelectionStepProps | null;
    highFeeStep: HighFeeConfirmationSheetProps | null;
    isDeviceStep: boolean;
    analyticsProperties: DeviceIntentTrackingProperties;
    intentComponentExtraProps: SignTransactionIntentComponentExtraProps;
  }>;

// Cosmos, XRP and Polkadot have editable fees but no fee choice in Send
function hasFeeChoices(currency: CryptoOrTokenCurrency): boolean {
  const { hasFeePresets, hasCustomFees } = getSendUiConfig(currency);
  return hasFeePresets || hasCustomFees;
}

function accountHasFeeChoices(account: AccountLike): boolean {
  try {
    return hasFeeChoices(getAccountCurrency(account));
  } catch {
    return false;
  }
}

function createTransactionSignatureIntent(
  input: SignTransactionIntentInput,
  onResult: (signedOperation: SignedOperation) => void,
) {
  return createIntent(signTransactionIntentPlatformDefinition, input, { onResult });
}

export function useTransactionSignatureDrawerViewModel({
  request,
  onClose,
}: Props): TransactionSignatureDrawerViewModel {
  const { account, parentAccount, liveTx, canEditFees, hasFeesProvided, manifestId, manifestName } =
    request;
  const sourceFlow = getSignatureSourceFlow(manifestId, WC_ID);

  const isFeeSelectionEnabled = useDeviceIntentFeeSelectionEnabled(manifestId);
  const [hasFeeStep] = useState(
    () => isFeeSelectionEnabled && Boolean(canEditFees) && accountHasFeeChoices(account),
  );
  const [step, setStep] = useState<SignatureStep>(hasFeeStep ? "fees" : "device");
  const stepRef = useRef(step);
  const [isFeeSheetMounted, setIsFeeSheetMounted] = useState(hasFeeStep);
  const [feeStepTransaction, setFeeStepTransaction] = useState<Transaction | null>(null);
  const [feeStepDeviceInitInput, setFeeStepDeviceInitInput] = useState<InitializationInput | null>(
    null,
  );
  const resolveFeeTransactionRef = useRef<((tx: Transaction) => void) | null>(null);
  const [isHighFeeSheetMounted, setIsHighFeeSheetMounted] = useState(false);
  const resolveHighFeeRef = useRef<(() => void) | null>(null);

  const waitForHighFeeConfirmation = useCallback(
    () =>
      new Promise<void>(resolve => {
        resolveHighFeeRef.current = resolve;
        stepRef.current = "highFee";
        setStep("highFee");
        setIsHighFeeSheetMounted(true);
      }),
    [],
  );

  const prepare = useCallback(
    async (
      currentRequest: WalletApiDeviceIntentSignRequest,
    ): Promise<{
      deviceInitializationInput: InitializationInput;
      intentInput: SignTransactionIntentInput;
    }> => {
      const {
        account: reqAccount,
        parentAccount: reqParentAccount,
        liveTx: reqLiveTx,
        appName,
        dependencies,
      } = currentRequest;
      const mainAccount = getMainAccount(reqAccount, reqParentAccount ?? undefined);
      const tokenCurrency = reqAccount.type === "TokenAccount" ? reqAccount.token : undefined;

      const deviceInitPromise = buildDeviceInitializationInput({
        appRequest: {
          account: mainAccount,
          tokenCurrency,
          appName,
          dependencies: dependenciesToAppRequests(dependencies),
        },
        flow: FlowName.unknown,
      });

      if (hasFeeStep) {
        const [initialTransaction, deviceInitializationInput] = await Promise.all([
          prepareSignTransaction(reqAccount, reqParentAccount ?? undefined, reqLiveTx),
          deviceInitPromise,
        ]);
        const feeTransactionPromise = new Promise<Transaction>(resolve => {
          resolveFeeTransactionRef.current = resolve;
        });
        setFeeStepTransaction(initialTransaction);
        setFeeStepDeviceInitInput(deviceInitializationInput);
        const confirmedTransaction = await feeTransactionPromise;
        return {
          deviceInitializationInput,
          intentInput: {
            account: reqAccount,
            parentAccount: reqParentAccount ?? undefined,
            transaction: confirmedTransaction,
            tokenCurrency,
          },
        };
      }

      const [{ transaction, hasHighFees }, deviceInitializationInput] = await Promise.all([
        prepareSignTransaction(reqAccount, reqParentAccount ?? undefined, reqLiveTx).then(
          async signTransaction => {
            const bridge = await getAccountBridge(mainAccount);
            const prepared = await bridge.prepareTransaction(mainAccount, signTransaction);
            const status = await bridge.getTransactionStatus(mainAccount, prepared);
            const statusError = status.errors.sender ?? Object.values(status.errors).find(Boolean);
            if (statusError) {
              throw statusError;
            }
            return { transaction: prepared, hasHighFees: Boolean(status.warnings?.feeTooHigh) };
          },
        ),
        deviceInitPromise,
      ]);

      if (hasHighFees) {
        await waitForHighFeeConfirmation();
      }

      return {
        deviceInitializationInput,
        intentInput: {
          account: reqAccount,
          parentAccount: reqParentAccount ?? undefined,
          transaction,
          tokenCurrency,
        },
      };
    },
    [hasFeeStep, waitForHighFeeConfirmation],
  );

  // transaction.sign has no cancel channel: a dismissed request maps to UserRefusedOnDevice.
  const onCancel = useCallback(() => {
    request.onError(new UserRefusedOnDevice());
  }, [request]);

  const baseViewModel = useDeviceIntentSignRequest({
    request,
    prepare,
    createSignatureIntent: createTransactionSignatureIntent,
    onSuccess: request.onSuccess,
    onError: request.onError,
    onCancel,
    onClose,
  });

  const { onUserCancel } = baseViewModel;

  const onFeesConfirmed = useCallback((feeTransaction: Transaction) => {
    stepRef.current = "device";
    setStep("device");
    resolveFeeTransactionRef.current?.(feeTransaction);
    resolveFeeTransactionRef.current = null;
  }, []);

  const onFeeStepRejected = useCallback(() => {
    if (stepRef.current !== "fees") return;
    onUserCancel();
  }, [onUserCancel]);

  const onFeeSheetHidden = useCallback(() => setIsFeeSheetMounted(false), []);

  const feeStep = useMemo<FeeSelectionStepProps | null>(
    () =>
      isFeeSheetMounted && feeStepTransaction
        ? {
            account,
            parentAccount,
            transaction: feeStepTransaction,
            hasFeesProvided: Boolean(hasFeesProvided),
            manifestId,
            manifestName,
            sourceFlow,
            isOpen: step === "fees",
            onConfirm: onFeesConfirmed,
            onReject: onFeeStepRejected,
            onHidden: onFeeSheetHidden,
          }
        : null,
    [
      account,
      feeStepTransaction,
      hasFeesProvided,
      isFeeSheetMounted,
      manifestId,
      manifestName,
      onFeeSheetHidden,
      onFeeStepRejected,
      onFeesConfirmed,
      parentAccount,
      sourceFlow,
      step,
    ],
  );

  const onHighFeeConfirmed = useCallback(() => {
    stepRef.current = "device";
    setStep("device");
    resolveHighFeeRef.current?.();
    resolveHighFeeRef.current = null;
  }, []);

  const onHighFeeRejected = useCallback(() => {
    if (stepRef.current !== "highFee") return;
    onUserCancel();
  }, [onUserCancel]);

  const onHighFeeSheetHidden = useCallback(() => setIsHighFeeSheetMounted(false), []);

  const highFeeStep = useMemo<HighFeeConfirmationSheetProps | null>(
    () =>
      isHighFeeSheetMounted
        ? {
            isOpen: step === "highFee",
            onConfirm: onHighFeeConfirmed,
            onReject: onHighFeeRejected,
            onHidden: onHighFeeSheetHidden,
          }
        : null,
    [isHighFeeSheetMounted, onHighFeeConfirmed, onHighFeeRejected, onHighFeeSheetHidden, step],
  );

  const analyticsProperties = useMemo<DeviceIntentTrackingProperties>(
    () => ({ manifestId, manifestName }),
    [manifestId, manifestName],
  );

  const recipient = baseViewModel.signatureIntent?.input.transaction.recipient ?? liveTx.recipient;

  const intentComponentExtraProps = useMemo<SignTransactionIntentComponentExtraProps>(
    () => ({
      manifestId,
      manifestName,
      recipient,
    }),
    [manifestId, manifestName, recipient],
  );

  return {
    sourceFlow,
    feeStep,
    highFeeStep,
    isDeviceStep: step === "device",
    analyticsProperties,
    intentComponentExtraProps,
    ...baseViewModel,
    deviceInitializationInput: baseViewModel.deviceInitializationInput ?? feeStepDeviceInitInput,
  };
}
