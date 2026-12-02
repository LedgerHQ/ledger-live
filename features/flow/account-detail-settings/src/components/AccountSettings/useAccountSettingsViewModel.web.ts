import { useCallback, useMemo } from "react";
import { MAX_ACCOUNT_NAME_LENGTH, validateNameEdition } from "@domain/entity-account-name";
import type { AdvancedLogsContentProps } from "../AdvancedLogsContent/types";
import { getAccountExplorerUrl } from "../../logic/getAccountExplorerUrl";
import type { AccountSettingsAccount, AccountSettingsAdapter } from "./types";

export type AccountSettingsViewModel = Readonly<{
  accountName: string;
  ticker: string;
  nameMaxLength: number;
  isNameEditDisabled: boolean;
  advancedLogs: AdvancedLogsContentProps;
  onConfirmName: (name: string) => void;
  onConfirmRemove: () => void;
  explorerUrl?: string;
  onManageAssets?: () => void;
}>;

export function useAccountSettingsViewModel<TAccount extends AccountSettingsAccount>(
  account: TAccount,
  adapter: AccountSettingsAdapter<TAccount>,
  onClose: () => void,
  onManageAssets?: () => void,
): AccountSettingsViewModel {
  const { isNameEditDisabled, getAccountName, getAdvancedLogs, renameAccount, removeAccount } =
    adapter;

  const onConfirmName = useCallback(
    (name: string) => {
      renameAccount(account, validateNameEdition(account, name));
      onClose();
    },
    [account, renameAccount, onClose],
  );

  const onConfirmRemove = useCallback(() => {
    removeAccount(account);
    onClose();
  }, [account, removeAccount, onClose]);

  const handleManageAssets = useMemo(() => {
    if (!onManageAssets) return undefined;

    return () => {
      onClose();
      onManageAssets();
    };
  }, [onClose, onManageAssets]);

  const advancedLogs = useMemo<AdvancedLogsContentProps>(
    () => ({ logs: getAdvancedLogs(account) }),
    [account, getAdvancedLogs],
  );

  return {
    accountName: getAccountName(account),
    ticker: account.currency.ticker,
    nameMaxLength: MAX_ACCOUNT_NAME_LENGTH,
    isNameEditDisabled,
    advancedLogs,
    onConfirmName,
    onConfirmRemove,
    explorerUrl: getAccountExplorerUrl(account),
    onManageAssets: handleManageAssets,
  };
}
