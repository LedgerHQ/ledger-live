import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { makeIntegrationTokenCurrency } from "tests/utils/distributionTestUtils";
import { getFundedCurrencyTickers } from "../getFundedCurrencyTickers";

const USDC = "ethereum/erc20/usd__coin";
const USDT = "ethereum/erc20/usd_tether__erc20_";

describe("getFundedCurrencyTickers", () => {
  const ethereum = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });

  it("should map each funded currency id to its ticker when some balances are zero", () => {
    const emptyEthereum = { ...ethereum, balance: new BigNumber(0) };
    const usdc = {
      ...genTokenAccount(1, ethereum, makeIntegrationTokenCurrency(USDC, "USDC", "USD Coin")),
      balance: new BigNumber(5),
    };
    const emptyUsdt = {
      ...genTokenAccount(2, ethereum, makeIntegrationTokenCurrency(USDT, "USDT", "Tether")),
      balance: new BigNumber(0),
    };

    expect(getFundedCurrencyTickers([emptyEthereum, usdc, emptyUsdt])).toEqual(
      new Map([[USDC, "USDC"]]),
    );
  });

  it("should keep the ticker of the account currency when it differs from the asset group", () => {
    const usdtOnEthereum = {
      ...genTokenAccount(3, ethereum, makeIntegrationTokenCurrency(USDT, "USDTE", "Tether")),
      balance: new BigNumber(10),
    };

    expect(getFundedCurrencyTickers([usdtOnEthereum])).toEqual(new Map([[USDT, "USDTE"]]));
  });
});
