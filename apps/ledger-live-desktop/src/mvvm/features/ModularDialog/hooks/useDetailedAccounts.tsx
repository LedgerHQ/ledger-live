import { useCallback, useMemo } from "react";
import { useSelector } from "LLD/hooks/redux";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { useCountervaluesCache } from "@features/platform-market-countervalues";
import {
  AccountTuple,
  getAccountTuplesForCurrency,
} from "@ledgerhq/live-common/utils/getAccountTuplesForCurrency";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { counterValueCurrencySelector } from "~/renderer/reducers/settings";
import { BaseRawDetailedAccount } from "@ledgerhq/live-common/modularDrawer/types/detailedAccount";
import { useDetailedAccountsCore } from "@ledgerhq/live-common/modularDrawer/hooks/useDetailedAccountsCore";
import { isTokenCurrency } from "@ledgerhq/live-common/currencies/helpers";
import { useModularDialogAnalytics } from "../analytics/useModularDialogAnalytics";
import { MODULAR_DIALOG_PAGE_NAME } from "../analytics/modularDialog.types";
import { useOpenAssetFlow } from "./useOpenAssetFlow";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { Account, AccountLike } from "@ledgerhq/types-live";
import { useBatchMaybeAccountName } from "~/renderer/reducers/wallet";
import orderBy from "lodash/orderBy";
import {
  modularDialogFlowSelector,
  modularDialogSourceSelector,
} from "~/renderer/reducers/modularDialog";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useLLDCoinFamily } from "~/renderer/families";

export const useDetailedAccounts = (
  asset: CryptoOrTokenCurrency,
  onAccountSelected?: (account: AccountLike, parentAccount?: Account) => void,
) => {
  const { trackModularDialogEvent } = useModularDialogAnalytics();
  const counterValuesState = useCountervaluesCache();
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const source = useSelector(modularDialogSourceSelector);
  const flow = useSelector(modularDialogFlowSelector);
  const nestedAccounts = useSelector(accountsSelector);
  const { openAddAccountFlow } = useOpenAssetFlow(
    { location: ModularDrawerLocation.ADD_ACCOUNT },
    source,
  );

  const currencyTuples = useMemo(
    () => getAccountTuplesForCurrency(asset, nestedAccounts),
    [asset, nestedAccounts],
  );

  // Every tuple holds an account of the same currency, so any of them gives the family
  const family = currencyTuples[0]?.account.currency.family;
  // Only the send flow loads the family, so other flows never suspend
  const { isTransferDisabled } = useLLDCoinFamily(flow === "send" ? family : undefined);

  // Wrapper to close the drawer after account selection (from Dialog)
  const wrappedOnAccountSelected = useCallback(
    (account: AccountLike, parentAccount?: Account) => {
      if (onAccountSelected) {
        onAccountSelected(account, parentAccount);
        setDrawer();
      }
    },
    [onAccountSelected],
  );

  const isATokenCurrency = useMemo(() => isTokenCurrency(asset), [asset]);

  const accounts = useMemo(() => {
    const accountTuples = currencyTuples.filter(({ account, subAccount }) => {
      if (!subAccount) return !isTransferDisabled?.(account, null);
      return !isTransferDisabled?.(subAccount, account);
    });
    return orderBy(accountTuples, [(tuple: AccountTuple) => tuple.account.balance], ["desc"]);
  }, [currencyTuples, isTransferDisabled]);

  const overridedAccountName = useBatchMaybeAccountName(accounts.map(({ account }) => account));

  // Use the shared core hook for detailed accounts logic
  const { createBaseDetailedAccounts } = useDetailedAccountsCore(
    counterValuesState,
    counterValueCurrency,
  );

  const detailedAccounts: BaseRawDetailedAccount[] = useMemo(() => {
    const accountNameMap: Record<string, string> = {};
    for (const [index, { account }] of accounts.entries()) {
      const name = overridedAccountName[index];
      if (name) {
        accountNameMap[account.id] = name;
      }
    }

    return createBaseDetailedAccounts({
      asset,
      accountTuples: accounts,
      accountNameMap,
      isTokenCurrency: isATokenCurrency,
    });
  }, [accounts, isATokenCurrency, overridedAccountName, createBaseDetailedAccounts, asset]);

  const onAddAccountClick = useCallback(() => {
    trackModularDialogEvent("button_clicked", {
      button: "Add a new account",
      page: MODULAR_DIALOG_PAGE_NAME.MODULAR_ACCOUNT_SELECTION,
    });
    openAddAccountFlow(asset, wrappedOnAccountSelected);
  }, [asset, openAddAccountFlow, trackModularDialogEvent, wrappedOnAccountSelected]);

  return { detailedAccounts, accounts, onAddAccountClick };
};
