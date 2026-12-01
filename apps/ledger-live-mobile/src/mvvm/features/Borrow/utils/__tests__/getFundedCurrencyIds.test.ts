import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFundedCurrencyIds } from "../getFundedCurrencyIds";

describe("getFundedCurrencyIds", () => {
  it("returns the currency ids of the accounts with a positive balance", () => {
    const ethereum = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });
    const emptyEthereum = { ...ethereum, balance: new BigNumber(0) };
    const bitcoin = {
      ...genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") }),
      balance: new BigNumber(5),
    };
    const fundedToken = { ...genTokenAccount(1, ethereum), balance: new BigNumber(3) };
    const emptyToken = { ...genTokenAccount(2, ethereum), balance: new BigNumber(0) };

    expect(getFundedCurrencyIds([emptyEthereum, bitcoin, fundedToken, emptyToken])).toEqual(
      new Set(["bitcoin", fundedToken.token.id]),
    );
  });
});
