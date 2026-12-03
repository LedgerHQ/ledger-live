import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import {
  buildDistributionItem,
  makeIntegrationTokenCurrency,
} from "tests/utils/distributionTestUtils";
import { useBorrowAssetCtaViewModel } from "../useBorrowAssetCtaViewModel";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const ETHEREUM_USDT = "ethereum/erc20/usd_tether__erc20_";
const ARBITRUM_USDT = "arbitrum/erc20/tether_usd";
const WBTC = "ethereum/erc20/wrapped_bitcoin";

const ethereum = genAccount("borrow-cta-eth", { currency: getCryptoCurrencyById("ethereum") });
const fundedTokenAccount = (index: number, id: string, ticker = "USDT") => ({
  ...genTokenAccount(index, ethereum, makeIntegrationTokenCurrency(id, ticker, "Tether")),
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

  beforeEach(() => {
    jest.clearAllMocks();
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

  it("takes the ticker of the targeted currency, not of the asset group", () => {
    const aggregatedUsdt = buildDistributionItem({
      currency: makeIntegrationTokenCurrency(ARBITRUM_USDT, "USDT", "Tether"),
      accounts: [fundedTokenAccount(3, ETHEREUM_USDT, "USDTE")],
    });

    const { result } = renderViewModel(aggregatedUsdt);

    expect(result.current.target).toEqual({ role: "loan", currencyId: ETHEREUM_USDT });
    expect(result.current.ticker).toBe("USDTE");
  });

  it("opens the Borrow deposit flow with a new openId on each click", () => {
    const { result } = renderViewModel(usdtItem);

    act(() => result.current.onClick());
    act(() => result.current.onClick());

    expect(mockNavigate).toHaveBeenCalledWith("/borrow", {
      state: {
        source: "asset_page",
        intent: "deposit",
        loanCurrencyId: ETHEREUM_USDT,
        returnTo: expect.any(String),
        openId: expect.any(String),
      },
    });
    const [first, second] = mockNavigate.mock.calls.map(([, options]) => options.state.openId);
    expect(second).not.toBe(first);
  });
});
