import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { getFundedCurrencyIds } from "../getFundedCurrencyIds";

const usdc = {
  type: "TokenCurrency",
  id: "ethereum/erc20/usd__coin",
  ticker: "USDC",
  parentCurrency: getCryptoCurrencyById("ethereum"),
} as unknown as TokenCurrency;
const usdt = {
  type: "TokenCurrency",
  id: "ethereum/erc20/usd_tether__erc20_",
  ticker: "USDT",
  parentCurrency: getCryptoCurrencyById("ethereum"),
} as unknown as TokenCurrency;

describe("getFundedCurrencyIds", () => {
  it("returns the currency ids of the accounts with a positive balance", () => {
    const ethereum = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });
    const emptyEthereum = { ...ethereum, balance: new BigNumber(0) };
    const bitcoin = {
      ...genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") }),
      balance: new BigNumber(5),
    };
    const fundedToken = { ...genTokenAccount(1, ethereum, usdc), balance: new BigNumber(3) };
    const emptyToken = { ...genTokenAccount(2, ethereum, usdt), balance: new BigNumber(0) };

    expect(getFundedCurrencyIds([emptyEthereum, bitcoin, fundedToken, emptyToken])).toEqual(
      new Set(["bitcoin", fundedToken.token.id]),
    );
  });
});
