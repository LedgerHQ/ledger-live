import { useSelector } from "~/context/hooks";
import { useMemo } from "react";

import * as walletApi from "@ledgerhq/live-common/wallet-api/converters";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { walletSelector } from "~/reducers/wallet";
import { flattenAccountsSelector } from "~/reducers/accounts";
import { isTokenCurrency } from "@ledgerhq/live-common/currencies/helpers";

import { DefaultAccountSwapParamList } from "../../types";
import type {
  AccountLike,
  AnyAccountId,
  TokenAccount,
  WalletApiAccountId,
} from "@ledgerhq/types-live";

type SwapLiveUrlParams = {
  fromAccountId?: WalletApiAccountId;
  toAccountId?: WalletApiAccountId;
  toTokenId?: string;
  fromTokenId?: string;
  amountFrom?: string;
  affiliate?: string;
  toCurrencyId?: string;
  fromCurrencyId?: string;
  fromPath?: string;
};

const isTokenAccount = (account: AccountLike | TokenAccount): account is TokenAccount =>
  (account as TokenAccount).token !== undefined;

export const useTranslateToSwapAccount = (
  params: DefaultAccountSwapParamList | null,
): SwapLiveUrlParams => {
  const walletState = useSelector(walletSelector);
  const accounts = useSelector(flattenAccountsSelector);

  return useMemo(() => {
    const newParams: SwapLiveUrlParams = {};

    // Callers send either an app account id or a Wallet API id, which must stay as it is.
    const toWalletApiId = (id: AnyAccountId | WalletApiAccountId): WalletApiAccountId => {
      const account = accounts.find(a => a.id === id);
      return account
        ? walletApi.getWalletApiIdFromAccountId(account.id)
        : (id as WalletApiAccountId);
    };

    if (!params) {
      return {};
    }

    const defaultAccount = params.defaultAccount;
    const defaultCurrency = params.defaultCurrency;

    if (params.fromPath) newParams.fromPath = params.fromPath;
    if (params.affiliate) newParams.affiliate = params.affiliate;

    if (params.fromTokenId) newParams.fromTokenId = params.fromTokenId;
    if (params.toTokenId) newParams.toTokenId = params.toTokenId;
    if (params.amountFrom) newParams.amountFrom = params.amountFrom;
    if (params.toCurrencyId) newParams.toCurrencyId = params.toCurrencyId;
    if (params.fromCurrencyId) newParams.fromCurrencyId = params.fromCurrencyId;

    if (defaultAccount) {
      newParams.toAccountId = walletApi.accountToWalletAPIAccount(
        walletState.accountNames,
        defaultAccount,
        params?.defaultParentAccount,
      ).id;

      if (isTokenAccount(defaultAccount)) {
        const currency = getAccountCurrency(defaultAccount);
        newParams.toTokenId = walletApi.currencyToWalletAPICurrency(currency).id;
      } else if (defaultCurrency && isTokenCurrency(defaultCurrency)) {
        newParams.toTokenId = defaultCurrency.id;
      }
      return newParams;
    }

    if (params.toAccountId) {
      newParams.toAccountId = toWalletApiId(params.toAccountId);
    }

    if (params.fromAccountId) {
      newParams.fromAccountId = toWalletApiId(params.fromAccountId);
    }

    if (defaultCurrency) {
      if (isTokenCurrency(defaultCurrency)) {
        newParams.toTokenId = defaultCurrency.id;
      } else {
        newParams.toCurrencyId = defaultCurrency.id;
      }
    }

    return newParams;
  }, [params, accounts, walletState.accountNames]);
};
