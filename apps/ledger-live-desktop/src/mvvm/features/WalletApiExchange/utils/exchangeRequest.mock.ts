import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";

export const fromAccount = genAccount("exchange-source", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 1,
  subAccountsCount: 0,
});
export const toAccount = genAccount("exchange-target", {
  currency: getCryptoCurrencyById("bitcoin"),
  subAccountsCount: 0,
});

export function exchangeRequest(exchangeType = ExchangeType.SWAP): SwapUiRequest {
  const swap = exchangeType === ExchangeType.SWAP || exchangeType === ExchangeType.SWAP_NG;
  const source = { fromAccount, fromCurrency: fromAccount.currency, fromParentAccount: null };
  return {
    exchangeType,
    provider: "changelly",
    exchange: swap
      ? { ...source, toAccount, toCurrency: toAccount.currency, toParentAccount: null }
      : source,
    transaction: {
      family: "evm",
      mode: "send",
      nonce: 1,
      chainId: 1,
      gasLimit: new BigNumber(21000),
      gasPrice: new BigNumber(10),
      recipient: "recipient",
      amount: new BigNumber(100),
      sponsored: true,
    },
    feesStrategy: "medium",
    binaryPayload: "payload",
    signature: "signature",
    swapId: swap ? "swap-123" : undefined,
    magnitudeAwareRate: swap ? new BigNumber(2) : undefined,
  };
}
