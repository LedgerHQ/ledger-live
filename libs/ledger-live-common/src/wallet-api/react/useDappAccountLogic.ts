import { useMemo, useEffect, useState } from "react";
import { AccountLike, AnyAccountId, WalletApiAccountId } from "@ledgerhq/types-live";
import { AppManifest, DiscoverDB } from "../types";
import { getParentAccount } from "../../account";
import { getWalletApiIdFromAccountId } from "../converters";
import { SetCurrentAccountHistDb } from "./types";
import { useDappCurrentAccount } from "./useDappCurrentAccount";

function isAccountCompatibleWithNetworks(
  account: AccountLike,
  networks: { currency: string }[] | undefined,
): boolean {
  if (!networks) return false;
  const accountCurrencyId =
    account.type === "TokenAccount" ? account.token.id : account.currency.id;
  const accountNetworkCurrency =
    account.type === "TokenAccount" ? account.token.parentCurrencyId : account.currency.id;
  return networks.some(
    n => n.currency === accountCurrencyId || n.currency === accountNetworkCurrency,
  );
}

export function useDappAccountLogic({
  manifest,
  accounts,
  currentAccountHistDb,
  setCurrentAccountHistDb,
  initialAccountId,
}: {
  manifest: AppManifest;
  accounts: AccountLike[];
  currentAccountHistDb?: DiscoverDB["currentAccountHist"];
  setCurrentAccountHistDb?: SetCurrentAccountHistDb;
  initialAccountId?: AnyAccountId | WalletApiAccountId;
}) {
  const [initialAccountSelected, setInitialAccountSelected] = useState(false);
  const { currentAccount, setCurrentAccount, setCurrentAccountHist } = useDappCurrentAccount(
    manifest.id,
    setCurrentAccountHistDb,
  );

  const currentParentAccount = useMemo(() => {
    if (currentAccount) {
      return getParentAccount(currentAccount, accounts);
    }
  }, [currentAccount, accounts]);

  const currentAccountIdFromHist = useMemo(() => {
    return currentAccountHistDb?.[manifest.id];
  }, [manifest, currentAccountHistDb]);

  const currentAccountFromHist = useMemo(() => {
    if (!currentAccountIdFromHist) return undefined;
    const account = accounts.find(a => a.id === currentAccountIdFromHist);
    if (!account) return undefined;

    return isAccountCompatibleWithNetworks(account, manifest.dapp?.networks) ? account : undefined;
  }, [accounts, currentAccountIdFromHist, manifest.dapp?.networks]);

  const initialAccount = useMemo(() => {
    if (!initialAccountId) return;
    const account = accounts.find(
      a => a.id === initialAccountId || getWalletApiIdFromAccountId(a.id) === initialAccountId,
    );
    if (!account) return;
    return isAccountCompatibleWithNetworks(account, manifest.dapp?.networks) ? account : undefined;
  }, [accounts, initialAccountId, manifest.dapp?.networks]);

  useEffect(() => {
    if (initialAccountSelected) {
      return;
    }

    if (initialAccount && !initialAccountSelected) {
      setCurrentAccount(initialAccount);
      setCurrentAccountHist(manifest.id, initialAccount);
      setInitialAccountSelected(true);
      return;
    }

    if (currentAccountFromHist) {
      setCurrentAccount(currentAccountFromHist);
    }
  }, [
    initialAccountSelected,
    initialAccount,
    currentAccountFromHist,
    setCurrentAccount,
    setCurrentAccountHist,
    manifest.id,
  ]);

  return {
    currentAccount,
    currentAccountFromHist,
    setCurrentAccount,
    currentParentAccount,
    setCurrentAccountHist,
  };
}
