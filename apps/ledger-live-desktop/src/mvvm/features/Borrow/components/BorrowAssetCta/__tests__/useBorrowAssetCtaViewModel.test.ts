import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import {
  buildDistributionItem,
  makeIntegrationTokenCurrency,
} from "tests/utils/distributionTestUtils";
import { useBorrowAssetCtaViewModel } from "../useBorrowAssetCtaViewModel";

const ETHEREUM_USDT = "ethereum/erc20/usd_tether__erc20_";
const ARBITRUM_USDT = "arbitrum/erc20/tether_usd";
const WBTC = "ethereum/erc20/wrapped_bitcoin";

const ethereum = genAccount("borrow-cta-eth", { currency: getCryptoCurrencyById("ethereum") });
const fundedTokenAccount = (index: number, id: string) => ({
  ...genTokenAccount(index, ethereum, makeIntegrationTokenCurrency(id, "USDT", "Tether")),
  balance: new BigNumber(10),
});

const flags = ({ liveApp = true, markets = true } = {}) =>
  withFlagOverrides({
    ptxBorrowLiveApp: { enabled: liveApp, params: { manifest_id: "borrow" } },
    borrowMarkets: { enabled: markets, params: { markets: { [ETHEREUM_USDT]: [WBTC] } } },
  });

const renderViewModel = (
  distributionItem: Parameters<typeof useBorrowAssetCtaViewModel>[0]["distributionItem"],
  initialState = flags(),
) =>
  renderHook(() => useBorrowAssetCtaViewModel({ distributionItem, trackingPage: "Asset" }), {
    initialState,
  });

describe("useBorrowAssetCtaViewModel", () => {
  const usdtItem = buildDistributionItem({
    currency: makeIntegrationTokenCurrency(ETHEREUM_USDT, "USDT", "Tether"),
    accounts: [fundedTokenAccount(1, ETHEREUM_USDT)],
  });

  it("targets the loan role for a funded borrowable stablecoin", () => {
    const { result } = renderViewModel(usdtItem);

    expect(result.current.target).toEqual({ role: "loan", currencyId: ETHEREUM_USDT });
    expect(result.current.ticker).toBe("USDT");
  });

  it("has no target when the Borrow live app is disabled", () => {
    const { result } = renderViewModel(usdtItem, flags({ liveApp: false }));

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when borrowMarkets is disabled", () => {
    const { result } = renderViewModel(usdtItem, flags({ markets: false }));

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when the user does not hold the asset", () => {
    const { result } = renderViewModel(undefined);

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when only another network of the asset is funded", () => {
    const aggregatedUsdt = buildDistributionItem({
      currency: makeIntegrationTokenCurrency(ETHEREUM_USDT, "USDT", "Tether"),
      accounts: [fundedTokenAccount(2, ARBITRUM_USDT)],
    });

    const { result } = renderViewModel(aggregatedUsdt);

    expect(result.current.target).toBeUndefined();
  });
});
