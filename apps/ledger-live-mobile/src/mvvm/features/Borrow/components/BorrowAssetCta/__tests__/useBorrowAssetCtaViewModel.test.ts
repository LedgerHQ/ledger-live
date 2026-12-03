import BigNumber from "bignumber.js";
import { track } from "@shared/analytics";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AccountLike, DistributionItem } from "@ledgerhq/types-live";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useBorrowAssetCtaViewModel } from "../useBorrowAssetCtaViewModel";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const fundedAccount = (currencyId: string, balance = 10) => ({
  ...genAccount(`borrow-cta-${currencyId}`, { currency: getCryptoCurrencyById(currencyId) }),
  balance: new BigNumber(balance),
});

const distributionItem = (currencyId: string, accounts: AccountLike[]): DistributionItem => ({
  currency: getCryptoCurrencyById(currencyId),
  distribution: 1,
  accounts,
  amount: 0,
});

const flags = ({ liveApp = true, markets = true } = {}) =>
  withFlagOverrides({
    ptxBorrowLiveApp: { enabled: liveApp, params: { manifest_id: "borrow" } },
    borrowMarkets: { enabled: markets, params: { markets: { ethereum: ["bitcoin"] } } },
  });

const renderViewModel = (item: DistributionItem | undefined, overrideInitialState = flags()) =>
  renderHook(
    () => useBorrowAssetCtaViewModel({ distributionItem: item, trackingPage: "Asset Detail" }),
    { overrideInitialState },
  );

describe("useBorrowAssetCtaViewModel", () => {
  const ethereumItem = distributionItem("ethereum", [fundedAccount("ethereum")]);
  const bitcoinItem = distributionItem("bitcoin", [fundedAccount("bitcoin")]);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("targets the loan role for a funded borrowable currency", () => {
    const { result } = renderViewModel(ethereumItem);

    expect(result.current.target).toEqual({ role: "loan", currencyId: "ethereum" });
    expect(result.current.ticker).toBe("ETH");
  });

  it("targets the collateral role for a funded collateral", () => {
    const { result } = renderViewModel(bitcoinItem);

    expect(result.current.target).toEqual({ role: "collateral", currencyId: "bitcoin" });
  });

  it("has no target when the Borrow live app is disabled", () => {
    const { result } = renderViewModel(ethereumItem, flags({ liveApp: false }));

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when borrowMarkets is disabled", () => {
    const { result } = renderViewModel(ethereumItem, flags({ markets: false }));

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when the user does not hold the asset", () => {
    const { result } = renderViewModel(undefined);

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when the asset balance is zero", () => {
    const { result } = renderViewModel(distributionItem("bitcoin", [fundedAccount("bitcoin", 0)]));

    expect(result.current.target).toBeUndefined();
  });

  it("has no target when only another network of the asset is funded", () => {
    const { result } = renderViewModel(distributionItem("ethereum", [fundedAccount("arbitrum")]));

    expect(result.current.target).toBeUndefined();
  });

  it("tracks the click and opens the Borrow deposit flow on press", () => {
    const { result } = renderViewModel(ethereumItem);

    act(() => result.current.onPress());

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "borrow_asset_cta",
      flow: "borrow",
      page: "Asset Detail",
      currency: "ethereum",
      role: "loan",
    });
    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Borrow, {
      screen: ScreenName.Borrow,
      params: {
        source: "asset_page",
        intent: "deposit",
        loanCurrencyId: "ethereum",
        openId: expect.any(String),
      },
    });
  });

  it("takes the ticker of the targeted currency, not of the asset group", () => {
    const { result } = renderViewModel(
      distributionItem("ethereum", [fundedAccount("ethereum", 0), fundedAccount("polygon")]),
      withFlagOverrides({
        ptxBorrowLiveApp: { enabled: true, params: { manifest_id: "borrow" } },
        borrowMarkets: { enabled: true, params: { markets: { polygon: ["bitcoin"] } } },
      }),
    );

    expect(result.current.target).toEqual({ role: "loan", currencyId: "polygon" });
    expect(result.current.ticker).toBe(getCryptoCurrencyById("polygon").ticker);
  });

  it("opens the Borrow deposit flow with a new openId on each press", () => {
    const { result } = renderViewModel(ethereumItem);

    act(() => result.current.onPress());
    act(() => result.current.onPress());

    const [first, second] = mockNavigate.mock.calls.map(([, options]) => options.params.openId);
    expect(first).toEqual(expect.any(String));
    expect(second).not.toBe(first);
  });
});
