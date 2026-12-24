import { useSelector } from "~/context/hooks";
import { useMemo } from "react";

import * as walletApi from "@ledgerhq/live-common/wallet-api/converters";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { walletSelector } from "~/reducers/wallet";
import { isTokenCurrency } from "@ledgerhq/live-common/currencies/helpers";

import { DefaultAccountSwapParamList } from "../../types";
import type { AccountLike, TokenAccount, WalletApiAccountId } from "@ledgerhq/types-live";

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

  return useMemo(() => {
    const newParams: SwapLiveUrlParams = {};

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
      // @ts-expect-error FIXME LIVE-44804 string types harness
      newParams.toAccountId = params.toAccountId;
    }

    if (params.fromAccountId) {
      // @ts-expect-error FIXME LIVE-44804 string types harness
      newParams.fromAccountId = params.fromAccountId;
    }

    if (defaultCurrency) {
      if (isTokenCurrency(defaultCurrency)) {
        newParams.toTokenId = defaultCurrency.id;
      } else {
        newParams.toCurrencyId = defaultCurrency.id;
      }
    }

    return newParams;
  }, [params, walletState.accountNames]);
};
