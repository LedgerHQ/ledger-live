import { DdRum } from "@datadog/mobile-react-native";
import { DdRumReactNavigationTracking } from "@datadog/mobile-react-navigation";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { paramsTrackingPredicate, viewTrackingPredicate } from "./datadog";

jest.mock("@datadog/mobile-react-native", () => ({
  DdRum: { startView: jest.fn(), stopView: jest.fn() },
  InternalLog: { log: jest.fn() },
  SdkVerbosity: {},
}));
jest.mock("./const", () => ({
  ScreenName: {
    Account: "Account",
    AccountDetail: "AccountDetail",
    AssetDetail: "AssetDetail",
    Portfolio: "Portfolio",
  },
}));
jest.mock("./utils/datadogUtils", () => ({ buildFeatureFlagTags: jest.fn(() => ({})) }));

type TestRoute = { key: string; name: string; params?: object };

const swapTab: TestRoute = { key: "SwapTab-key", name: "SwapTab" };
const portfolio: TestRoute = { key: "Portfolio-key", name: "Portfolio" };
const bitcoinAssetDetail: TestRoute = {
  key: "AssetDetail-key",
  name: "AssetDetail",
  params: { currencyId: "bitcoin", source: "wallet" },
};

function createNavigationRef(initialRoute: TestRoute) {
  let currentRoute = initialRoute;
  let onStateChange = () => {};
  const navigationRef = {
    addListener: (_: string, listener: () => void) => {
      onStateChange = listener;
    },
    removeListener: jest.fn(),
    getCurrentRoute: () => currentRoute,
  };
  const navigate = (route: TestRoute) => {
    currentRoute = route;
    onStateChange();
  };
  return { navigationRef, navigate };
}

const startedViewNames = () => jest.mocked(DdRum.startView).mock.calls.map(([, name]) => name);

const startTracking = (initialRoute: TestRoute) => {
  const { navigationRef, navigate } = createNavigationRef(initialRoute);
  // @ts-expect-error partial navigation container
  DdRumReactNavigationTracking.startTrackingViews(navigationRef, {
    paramsTrackingPredicate,
    viewTrackingPredicate,
  });
  return navigate;
};

describe("view tracking", () => {
  afterEach(() => {
    DdRumReactNavigationTracking._resetInternalStateForTesting();
    jest.clearAllMocks();
  });

  it("leaves Portfolio to its manual view and tracks the tab revisited after it", () => {
    const navigate = startTracking(swapTab);

    navigate(portfolio);
    navigate(swapTab);

    expect(startedViewNames()).toEqual(["SwapTab", "SwapTab"]);
  });

  it("tags the asset detail view with its currency and keeps its groupable key", () => {
    const navigate = startTracking(swapTab);

    navigate(bitcoinAssetDetail);

    expect(DdRum.startView).toHaveBeenLastCalledWith("AssetDetail/key", "AssetDetail", {
      params: { currencyId: "bitcoin" },
    });
  });
});

const bitcoinAccountId = "js:2:bitcoin:xpub6TestExtendedPublicKeyForUnitTests0123:native_segwit";
const usdcAccountId = `js:2:ethereum:0x${"a1b2".repeat(10)}:+ethereum%2Ferc20%2Fusd__coin`;

const trackedParams = (name: string, params?: object) =>
  paramsTrackingPredicate({ key: `${name}-key`, name, params });

describe("paramsTrackingPredicate", () => {
  it.each([
    ["an asset detail", "AssetDetail", { currencyId: "bitcoin" }, "bitcoin"],
    ["an account detail", "AccountDetail", { accountId: bitcoinAccountId }, "bitcoin"],
    [
      "a token account detail",
      "AccountDetail",
      { accountId: usdcAccountId },
      "ethereum/erc20/usd__coin",
    ],
    ["an account with a currency", "Account", { currencyId: "solana" }, "solana"],
    ["an account by id", "Account", { accountId: bitcoinAccountId }, "bitcoin"],
    [
      "an account object",
      "Account",
      { account: genAccount("dogecoin-account", { currency: getCryptoCurrencyById("dogecoin") }) },
      "dogecoin",
    ],
  ])("tags %s with its currency", (_, name, params, currencyId) => {
    expect(trackedParams(name, params)).toEqual({ currencyId });
  });

  it.each([
    ["a malformed account id", "AccountDetail", { accountId: "not-an-account-id" }],
    [
      "a currency id holding an identifier",
      "AssetDetail",
      { currencyId: `solana/spl/${"A1b2".repeat(11)}` },
    ],
    ["a route without params", "AccountDetail", undefined],
    ["another screen", "SwapTab", { currencyId: "bitcoin" }],
  ])("sends no params for %s", (_, name, params) => {
    expect(trackedParams(name, params)).toBeUndefined();
  });
});
