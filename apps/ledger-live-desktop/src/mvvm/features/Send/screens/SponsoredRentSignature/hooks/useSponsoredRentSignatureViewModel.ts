import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Account, AccountLike, SignedOperation } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useSponsoredRentPayment } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredRentPayment";
import { useSelector } from "LLD/hooks/redux";
import { useRawTransactionAction } from "~/renderer/hooks/useConnectAppAction";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import logger from "~/renderer/logger";
import { openURL } from "~/renderer/linking";
import { useSendFlowActions, useSendFlowData } from "../../../context/SendFlowContext";
import { useSponsoredSend } from "../../../context/SponsoredSendContext";

export type SponsoredRentSignatureRequest = Readonly<{
  account: AccountLike;
  parentAccount: Account | null;
  transaction: string;
  broadcast: false;
}>;

export type SponsoredRentSignatureResult =
  | Readonly<{ signedOperation: SignedOperation | undefined | null; device: Device }>
  | Readonly<{ transactionSignError: Error }>;

const DEVICE_REFUSAL_ERROR_NAMES: ReadonlySet<string> = new Set([
  "TransactionRefusedOnDevice",
  "UserRefusedOnDevice",
]);

export type SponsoredRentSignatureViewModel = Readonly<{
  isCrafting: boolean;
  craftingLabel: string;
  submittingLabel: string;
  providerName: string;
  termsUrl: string | null;
  onOpenTerms: () => void;
  request: SponsoredRentSignatureRequest | null;
  action: ReturnType<typeof useRawTransactionAction>;
  onResult: (result: SponsoredRentSignatureResult) => void;
  signError: Error | null;
  onRetrySign: () => void;
  cancelLabel: string;
  onCancel: () => void;
  deviceName: string;
}>;

/** TX-A: raw-signs the rent payment for the provider to broadcast — never broadcast it here. */
export function useSponsoredRentSignatureViewModel(): SponsoredRentSignatureViewModel {
  const { t } = useTranslation();
  const { state: sendFlowState } = useSendFlowData();
  const { close } = useSendFlowActions();
  const { state, actions, providerName, providerTermsUrl, quote } = useSponsoredSend();

  const { isCrafting, submitSignature } = useSponsoredRentPayment({
    state,
    actions,
    approvedFee: quote?.value ?? null,
  });

  const account = sendFlowState.account.account;
  const parentAccount = sendFlowState.account.parentAccount;
  const deviceName = useSelector(getCurrentDevice)?.deviceName ?? "";

  const [signError, setSignError] = useState<Error | null>(null);

  const action = useRawTransactionAction();

  const toSign = state.toSign;
  const request = useMemo<SponsoredRentSignatureRequest | null>(() => {
    if (!account || !toSign) return null;
    return {
      account,
      parentAccount: parentAccount ?? null,
      transaction: toSign,
      broadcast: false,
    };
  }, [account, parentAccount, toSign]);

  const onResult = useCallback(
    (result: SponsoredRentSignatureResult) => {
      if ("signedOperation" in result) {
        if (result.signedOperation) submitSignature(result.signedOperation.signature);
      } else if ("transactionSignError" in result) {
        const error = result.transactionSignError;
        if (!DEVICE_REFUSAL_ERROR_NAMES.has(error.name)) {
          logger.critical(error);
        }
        // DeviceAction offers a retry for connect errors only, never for a sign error.
        setSignError(error);
      }
    },
    [submitSignature],
  );

  const onRetrySign = useCallback(() => {
    setSignError(null);
  }, []);

  const onOpenTerms = useCallback(() => {
    if (providerTermsUrl) openURL(providerTermsUrl);
  }, [providerTermsUrl]);

  return {
    isCrafting,
    craftingLabel: t("newSendFlow.sponsoredRentSignature.crafting"),
    submittingLabel: t("newSendFlow.sponsoredRentSignature.submitting"),
    providerName,
    termsUrl: providerTermsUrl,
    onOpenTerms,
    request,
    action,
    onResult,
    signError,
    onRetrySign,
    cancelLabel: t("newSendFlow.sponsoredFailure.cancel"),
    onCancel: close,
    deviceName,
  };
}
