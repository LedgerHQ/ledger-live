import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { getFundedCurrencyTickers } from "../getFundedCurrencyTickers";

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

const fundedAccount = (currencyId: string, balance: number) => ({
  ...genAccount(`borrow-${currencyId}`, { currency: getCryptoCurrencyById(currencyId) }),
  balance: new BigNumber(balance),
});

describe("getFundedCurrencyTickers", () => {
  it("should map each funded currency id to its ticker when some balances are zero", () => {
    const ethereum = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });
    const emptyEthereum = { ...ethereum, balance: new BigNumber(0) };
    const bitcoin = fundedAccount("bitcoin", 5);
    const fundedToken = { ...genTokenAccount(1, ethereum, usdc), balance: new BigNumber(3) };
    const emptyToken = { ...genTokenAccount(2, ethereum, usdt), balance: new BigNumber(0) };

    expect(getFundedCurrencyTickers([emptyEthereum, bitcoin, fundedToken, emptyToken])).toEqual(
      new Map([
        ["bitcoin", "BTC"],
        [fundedToken.token.id, "USDC"],
      ]),
    );
  });

  it("should keep only the funded network of an aggregated asset", () => {
    const tickers = getFundedCurrencyTickers([
      fundedAccount("ethereum", 0),
      fundedAccount("polygon", 10),
    ]);

    expect(tickers).toEqual(new Map([["polygon", getCryptoCurrencyById("polygon").ticker]]));
  });
});
