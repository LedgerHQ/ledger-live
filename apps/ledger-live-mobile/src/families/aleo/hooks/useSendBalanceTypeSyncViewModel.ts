import { useCallback, useState } from "react";
import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import {
  getMaxPrivateRecordsForAccount,
  getRecordLimitedAmount,
  isAleoAccount,
} from "@ledgerhq/live-common/families/aleo/utils";
import type { AleoAccount, AleoTokenAccount } from "@ledgerhq/live-common/families/aleo/types";
import type { SendBalanceTypeSyncProps } from "LLM/features/Send/utils/familySendSlots";
import { useSelector } from "~/context/hooks";
import { useLocale, useTranslation } from "~/context/Locale";
import { discreetModeSelector } from "~/reducers/settings";
import { useAleoPrivateSync } from "./useAleoPrivateSync";

type RecordLimit = Readonly<{
  account: AleoAccount | AleoTokenAccount;
  amount: BigNumber;
}>;

export type SendBalanceTypeSyncViewModel =
  | Readonly<{ status: "syncing"; title: string; progressLabel: string }>
  | Readonly<{
      status: "error";
      title: string;
      description: string;
      retryLabel: string;
      cancelLabel: string;
      onRetry: () => void;
      onCancel: () => void;
    }>
  | Readonly<{
      status: "recordLimit";
      title: string;
      description: string;
      continueLabel: string;
      onContinue: () => void;
    }>;

function getSendingAccount(
  syncedAccount: Account,
  transaction: Transaction,
): AleoAccount | AleoTokenAccount | null {
  const sendingAccount = transaction.subAccountId
    ? syncedAccount.subAccounts?.find(subAccount => subAccount.id === transaction.subAccountId)
    : syncedAccount;

  return sendingAccount && isAleoAccount(sendingAccount) ? sendingAccount : null;
}

export function useSendBalanceTypeSyncViewModel({
  account,
  transaction,
  onComplete,
  onClose,
}: SendBalanceTypeSyncProps): SendBalanceTypeSyncViewModel {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const discreet = useSelector(discreetModeSelector);
  const [recordLimit, setRecordLimit] = useState<RecordLimit | null>(null);

  const onAccountUpdated = useCallback(
    (syncedAccount: Account) => {
      if (!isAleoAccount(syncedAccount) || !syncedAccount.aleoResources?.provableApi) return;

      const sendingAccount = getSendingAccount(syncedAccount, transaction);
      const amount = sendingAccount ? getRecordLimitedAmount(sendingAccount) : null;
      if (sendingAccount && amount) {
        setRecordLimit({ amount, account: sendingAccount });
        return;
      }

      onComplete();
    },
    [transaction, onComplete],
  );

  const { progress, error, start } = useAleoPrivateSync({
    account,
    onAccountUpdated,
    autoStart: true,
  });

  if (error) {
    return {
      status: "error",
      title: t("aleo.send.balanceTypeSync.errorTitle"),
      description: t("aleo.send.balanceTypeSync.errorDescription"),
      retryLabel: t("common.tryAgain"),
      cancelLabel: t("common.cancel"),
      onRetry: start,
      onCancel: onClose,
    };
  }

  if (recordLimit) {
    const unit = getAccountCurrency(recordLimit.account).units[0];
    return {
      status: "recordLimit",
      continueLabel: t("common.continue"),
      onContinue: onComplete,
      title: t("aleo.send.balanceTypeSync.recordLimitTitle", {
        amount: formatCurrencyUnit(unit, recordLimit.amount, { showCode: true, locale, discreet }),
      }),
      description: t("aleo.send.balanceTypeSync.recordLimitDescription", {
        maxRecords: getMaxPrivateRecordsForAccount(recordLimit.account),
      }),
    };
  }

  return {
    status: "syncing",
    title: t("aleo.send.balanceTypeSync.title"),
    progressLabel: t("aleo.send.balanceTypeSync.progress", {
      percentage: Math.min(Math.round(progress), 100),
    }),
  };
}
