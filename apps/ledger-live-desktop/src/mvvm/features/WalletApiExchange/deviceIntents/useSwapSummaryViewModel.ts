import BigNumber from "bignumber.js";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { getMainAccount } from "@ledgerhq/live-common/account/index";
import type { ExchangeSwap } from "@ledgerhq/live-common/exchange/swap/types";
import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import type { AccountLike } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { currencySettingsForCurrencySelector, localeSelector } from "~/renderer/reducers/settings";
import { accountNameSelector } from "~/renderer/reducers/wallet";

function useSummaryAccountName(account: AccountLike, fallback: string): string {
  const accountId = account.type === "TokenAccount" ? account.parentId : account.id;
  return useSelector(state => accountNameSelector(state.wallet, { accountId })) ?? fallback;
}

export type SwapSummaryProps = Pick<
  SwapUiRequest,
  "transaction" | "amountExpectedTo" | "provider"
> & {
  exchange: ExchangeSwap;
  estimatedFees: string;
};

export function useSwapSummaryViewModel({
  transaction,
  amountExpectedTo,
  exchange,
  estimatedFees,
}: SwapSummaryProps) {
  const { fromAccount, fromCurrency, toAccount, toCurrency, fromParentAccount } = exchange;
  const feeCurrency = getMainAccount(fromAccount, fromParentAccount).currency;
  const sourceAccount = useSummaryAccountName(fromAccount, fromCurrency.name);
  const targetAccount = useSummaryAccountName(toAccount, toCurrency.name);
  const sourceUnit = useSelector(
    state => currencySettingsForCurrencySelector(state, fromCurrency).unit,
  );
  const targetUnit = useSelector(
    state => currencySettingsForCurrencySelector(state, toCurrency).unit,
  );
  const feeUnit = useSelector(
    state => currencySettingsForCurrencySelector(state, feeCurrency).unit,
  );
  const options = { locale: useSelector(localeSelector), disableRounding: true, showCode: true };

  return {
    sourceAccount,
    targetAccount,
    amountSent: formatCurrencyUnit(sourceUnit, transaction.amount, options),
    amountReceived:
      amountExpectedTo === undefined
        ? undefined
        : formatCurrencyUnit(targetUnit, new BigNumber(amountExpectedTo), options),
    fees: formatCurrencyUnit(feeUnit, new BigNumber(estimatedFees || 0), options),
  };
}
