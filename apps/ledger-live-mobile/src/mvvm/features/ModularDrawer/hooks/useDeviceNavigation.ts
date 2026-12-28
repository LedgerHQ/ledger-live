import { useCallback, useRef } from "react";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { type CryptoCurrency, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { useOpenSelectDevice } from "LLM/features/DeviceSelection/hooks/useOpenSelectDevice";
import { useIsAddAccountOnExecutor } from "LLM/features/Accounts/hooks/useIsAddAccountOnExecutor";
import { useOpenAddAccountOnExecutor } from "LLM/features/Accounts/hooks/useOpenAddAccountOnExecutor";
import { AddAccountContexts } from "../../Accounts/screens/AddAccount/enums";
import { useSelector } from "~/context/hooks";
import { Account, TokenAccount } from "@ledgerhq/types-live";
import { makeEmptyTokenAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import type { ModularDrawerProps } from "../ModularDrawer";
import { modularDrawerStateSelector } from "~/reducers/modularDrawer";

type UseDeviceNavigationParams = {
  onClose?: () => void;
  onSilentClose?: () => void;
  resetSelection: () => void;
  onAccountSelected: ModularDrawerProps["onAccountSelected"];
};

function getAccountToReturn(
  parentAccount: Account,
  pendingTokenCurrency: TokenCurrency | null,
): { account: Account | TokenAccount; parent?: Account } {
  if (pendingTokenCurrency) {
    // Find existing token account or create an empty one
    const existingTokenAccount = parentAccount.subAccounts?.find(
      (subAcc): subAcc is TokenAccount =>
        subAcc.type === "TokenAccount" && subAcc.token.id === pendingTokenCurrency.id,
    );
    const tokenAccount =
      existingTokenAccount || makeEmptyTokenAccount(parentAccount, pendingTokenCurrency);
    return { account: tokenAccount, parent: parentAccount };
  }
  return { account: parentAccount };
}

export function useDeviceNavigation({
  onClose,
  onSilentClose,
  resetSelection,
  onAccountSelected,
}: UseDeviceNavigationParams) {
  const openSelectDevice = useOpenSelectDevice();
  const openAddAccountOnExecutor = useOpenAddAccountOnExecutor();
  const isAddAccountOnExecutor = useIsAddAccountOnExecutor();
  const { flow } = useSelector(modularDrawerStateSelector);
  // Store the original token currency to return the correct account type after account creation
  const pendingTokenCurrencyRef = useRef<TokenCurrency | null>(null);

  const isInline = flow !== "add_account";

  const onSuccess = useCallback(
    (res?: { scannedAccounts: Account[]; selected: Account[] }) => {
      const parentAccount = res?.selected && res.selected.length > 0 ? res.selected[0] : undefined;
      if (!parentAccount) return;

      const pendingTokenCurrency = pendingTokenCurrencyRef.current;
      pendingTokenCurrencyRef.current = null;

      // Get the correct account based on the original currency
      const { account, parent } = getAccountToReturn(parentAccount, pendingTokenCurrency);
      onAccountSelected?.(account, parent);
    },
    [onAccountSelected],
  );

  const navigateToDevice = useCallback(
    (selectedAsset: CryptoCurrency, createTokenAccount?: boolean) => {
      // Use silent close so the drawer UI disappears without firing the cancel callback.
      // This keeps the current account.request pending while the user navigates through the device flow.
      // onClose (= closeDrawer, fires cancel) is kept for onCloseNavigation so it still fires if the user abandons.
      (onSilentClose ?? onClose)?.();
      resetSelection();

      if (!isInline && isAddAccountOnExecutor(selectedAsset)) {
        openAddAccountOnExecutor({
          currency: selectedAsset,
          createTokenAccount,
          context: AddAccountContexts.AddAccounts,
          onCloseNavigation: onClose,
        });
        return;
      }

      // Number of screens in the navigation stack to pop when closing:
      // SelectDevice (1) + AddAccounts flow (1) = 2 screens to pop
      const navigationDepth = isInline ? 2 : undefined;

      openSelectDevice({
        currency: selectedAsset,
        createTokenAccount,
        context: AddAccountContexts.AddAccounts,
        inline: isInline,
        onCloseNavigation: onClose,
        navigationDepth,
        onSuccess,
      });
    },
    [
      onClose,
      onSilentClose,
      resetSelection,
      openSelectDevice,
      openAddAccountOnExecutor,
      isAddAccountOnExecutor,
      isInline,
      onSuccess,
    ],
  );

  const navigateToDeviceWithCurrency = useCallback(
    (selectedCurrency: CryptoOrTokenCurrency) => {
      const isToken = selectedCurrency.type === "TokenCurrency";
      const asset = isToken
        ? getCryptoCurrencyById(selectedCurrency.parentCurrencyId)
        : selectedCurrency;
      const createTokenAccount = isToken;

      // Store the token currency so we can return the correct account type in onSuccess
      pendingTokenCurrencyRef.current = isToken ? selectedCurrency : null;

      navigateToDevice(asset, createTokenAccount);
    },
    [navigateToDevice],
  );

  return {
    navigateToDevice,
    navigateToDeviceWithCurrency,
  } as const;
}
