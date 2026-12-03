import BigNumber from "bignumber.js";
import type { CryptoOrTokenCurrency, Currency } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import type { AccountAsset } from "../../hooks/useAccountHeldAssets";
import { buildAccountAssetItems } from "../buildAccountAssetItems";

const ethereum = getCryptoCurrencyById("ethereum");
const usdt = mockTokenCurrency();
const matic = mockTokenCurrency({
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/matic"),
  ticker: "MATIC",
  name: "Polygon",
});

const RATES: Record<string, number> = {
  ETH: 2,
  [usdt.ticker]: 1,
  [matic.ticker]: 10,
};

const calculateCountervalue = (currency: Currency, value: BigNumber) =>
  value.times(RATES[currency.ticker] ?? 0);

const heldAsset = (currency: CryptoOrTokenCurrency, balance: number): AccountAsset => ({
  currency,
  account: {
    assetId: currency.id,
    balance: new BigNumber(balance),
    spendableBalance: new BigNumber(balance),
  },
});

const heldAssets = (ethBalance: number, usdtBalance: number, maticBalance: number) => [
  heldAsset(ethereum, ethBalance),
  heldAsset(usdt, usdtBalance),
  heldAsset(matic, maticBalance),
];

const defaultOptions = {
  nativeAssetId: ethereum.id,
  hideEmptyTokenAccounts: false,
  calculateCountervalue,
  trendSourcesOf: (assetId: string) => [assetId],
};

describe("buildAccountAssetItems", () => {
  it("lists the native coin and every token, sorted by value", () => {
    const items = buildAccountAssetItems(heldAssets(10, 50, 1), defaultOptions);

    expect(items.map(({ currency, value }) => [currency.id, value])).toEqual([
      [usdt.id, 50],
      ["ethereum", 20],
      [matic.id, 10],
    ]);
  });

  it("gives each row the trend sources of its asset and its share of the account value", () => {
    const items = buildAccountAssetItems(heldAssets(10, 50, 1), defaultOptions);

    expect(items.find(({ currency }) => currency.id === "ethereum")).toMatchObject({
      accounts: ["ethereum"],
      balance: 10,
      distribution: 0.25,
      isPlaceholder: false,
    });
  });

  it("hides empty tokens when the setting is on but always keeps the native coin", () => {
    const items = buildAccountAssetItems(heldAssets(0, 0, 1), {
      ...defaultOptions,
      hideEmptyTokenAccounts: true,
    });

    expect(items.map(({ currency }) => currency.id)).toEqual([matic.id, "ethereum"]);
  });

  it("keeps empty tokens when the setting is off", () => {
    const items = buildAccountAssetItems(heldAssets(0, 0, 1), defaultOptions);

    expect(items.map(({ currency }) => currency.id)).toContain(usdt.id);
  });
});
