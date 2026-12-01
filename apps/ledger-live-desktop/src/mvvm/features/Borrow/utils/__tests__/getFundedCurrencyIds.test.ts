import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { makeIntegrationTokenCurrency } from "tests/utils/distributionTestUtils";
import { getFundedCurrencyIds } from "../getFundedCurrencyIds";

const USDC = "ethereum/erc20/usd__coin";
const USDT = "ethereum/erc20/usd_tether__erc20_";

describe("getFundedCurrencyIds", () => {
  it("returns the currency ids of the accounts with a positive balance", () => {
    const ethereum = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });
    const emptyEthereum = { ...ethereum, balance: new BigNumber(0) };
    const usdc = {
      ...genTokenAccount(1, ethereum, makeIntegrationTokenCurrency(USDC, "USDC", "USD Coin")),
      balance: new BigNumber(5),
    };
    const emptyUsdt = {
      ...genTokenAccount(2, ethereum, makeIntegrationTokenCurrency(USDT, "USDT", "Tether")),
      balance: new BigNumber(0),
    };

    expect(getFundedCurrencyIds([emptyEthereum, usdc, emptyUsdt])).toEqual(new Set([USDC]));
  });
});
