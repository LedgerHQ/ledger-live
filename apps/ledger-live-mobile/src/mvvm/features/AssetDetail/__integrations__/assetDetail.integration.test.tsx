import React from "react";
import { Linking, Pressable, Text } from "react-native";
import { track, trackPage } from "@shared/analytics";
import type { CurrencyResult } from "@features/platform-currencies";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { JsonBodyType } from "msw";
import { http, HttpResponse, server } from "@tests/server";
import {
  act,
  render,
  renderWithReactQuery,
  screen,
  waitFor,
  within,
  withFlagOverrides,
} from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { findCryptoCurrencyById, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { BASE_NAVIGATOR_ID, NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import MarketScreen from "LLM/features/Market/screens/MarketScreen";
import { MARKET_SCREEN_TEST_IDS } from "LLM/features/Market/screens/MarketScreen/testIds";
import AssetDetailNavigator from "../Navigator";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";
import { ASSET_DETAIL_TEST_IDS } from "../testIds";
import { QUICK_ACTIONS_TEST_IDS } from "LLM/features/QuickActions/testIds";
import {
  useReceiveNetworkLedgerIds,
  useTradeAvailability,
  type TradeAvailability,
} from "@ledgerhq/asset-detail";

const mockIsCurrencyAvailable = jest.fn().mockReturnValue(false);
const mockIsAcceptedCurrency = jest.fn().mockReturnValue(false);
const mockUseCurrencyById = jest.fn<CurrencyResult, [string]>();
type TokenCurrency = Extract<NonNullable<CurrencyResult["currency"]>, { type: "TokenCurrency" }>;

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/platform/providers/RampCatalogProvider/useRampCatalog", () => ({
  useRampCatalog: () => ({ isCurrencyAvailable: mockIsCurrencyAvailable }),
}));

jest.mock("@ledgerhq/live-common/modularDrawer/hooks/useAcceptedCurrency", () => ({
  useAcceptedCurrency: () => mockIsAcceptedCurrency,
}));

jest.mock("@features/platform-currencies", () => ({
  ...jest.requireActual("@features/platform-currencies"),
  useCurrencyById: (id: string) => mockUseCurrencyById(id),
}));

jest.mock("@ledgerhq/asset-detail", () => ({
  ...jest.requireActual("@ledgerhq/asset-detail"),
  useTradeAvailability: jest.fn(),
  useReceiveNetworkLedgerIds: jest.fn(),
}));

const mockedUseTradeAvailability = jest.mocked(useTradeAvailability);
const mockedUseReceiveNetworkLedgerIds = jest.mocked(useReceiveNetworkLedgerIds);
const setAvailability = (overrides: Partial<TradeAvailability> = {}) =>
  mockedUseTradeAvailability.mockReturnValue({
    availableOnBuy: true,
    availableOnSell: true,
    availableOnSwap: true,
    isCurrencySupported: true,
    isResolved: true,
    ...overrides,
  } as TradeAvailability);

// useAccountBridgeMany suspends on the dynamic coin-module import — bypass it
// so tests don't need a Suspense boundary and don't depend on import resolution timing.
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: jest.fn(),
  useAccountBridgeOrNull: jest.fn(),
  useAccountBridgeMany: jest.fn((accounts: Account[]) =>
    accounts.map(() => ({ isAccountEmpty: () => false })),
  ),
}));

const Stack = createNativeStackNavigator<BaseNavigatorStackParamList, typeof BASE_NAVIGATOR_ID>();

type NavigatorParams = {
  currencyId: string;
  source?: string;
  marketState?: { id: string; ledgerIds?: string[] };
};

function BorrowRouteProbe({ route }: { route: { params?: object } }) {
  return <Text testID="borrow-route-params">{JSON.stringify(route.params ?? {})}</Text>;
}

function PerpsRouteProbe({ route }: { route: { params?: object } }) {
  return <Text testID="perps-route-params">{JSON.stringify(route.params ?? {})}</Text>;
}

function AssetDetailTestNavigator({
  params = { currencyId: "bitcoin" },
}: {
  params?: NavigatorParams;
} = {}) {
  return (
    <NotificationsPromptProvider>
      <Stack.Navigator id={BASE_NAVIGATOR_ID}>
        <Stack.Screen
          name={NavigatorName.AssetDetail}
          component={AssetDetailNavigator}
          initialParams={{
            screen: ScreenName.AssetDetail,
            params,
          }}
          options={{ headerShown: false }}
        />
        <Stack.Screen name={ScreenName.MarketList} component={MarketScreen} />
        <Stack.Screen name={NavigatorName.Borrow} component={BorrowRouteProbe} />
        <Stack.Screen name={NavigatorName.Perps} component={PerpsRouteProbe} />
      </Stack.Navigator>
    </NotificationsPromptProvider>
  );
}

function withAccounts(
  accounts: { seed: string; currencyId: string; balance?: number; operationsSize?: number }[],
) {
  return {
    overrideInitialState: (state: State): State => ({
      ...state,
      accounts: {
        ...state.accounts,
        active: accounts.map(({ seed, currencyId, balance, operationsSize = 0 }) => {
          const currency = getCryptoCurrencyById(currencyId);
          const account = genAccount(seed, { currency, operationsSize });
          if (balance !== undefined) {
            account.balance = account.balance.times(0).plus(balance);
          }
          return account;
        }),
      },
    }),
  };
}

function withBtcAccounts(count: number, operationsSize = 0) {
  return withAccounts(
    Array.from({ length: count }, (_, i) => ({
      seed: `bitcoin-${i}`,
      currencyId: "bitcoin",
      operationsSize,
      balance: 100_000_000,
    })),
  );
}

const withPerps = ({
  entryPointsEnabled = true,
  accountCurrencyId,
}: {
  entryPointsEnabled?: boolean;
  accountCurrencyId?: string;
} = {}) => ({
  overrideInitialState: withFlagOverrides(
    {
      entryPointsServices: { enabled: entryPointsEnabled, params: { services: ["perps"] } },
      ptxPerpsLiveAppMobile: { enabled: true, params: { manifest_id: "perps" } },
    },
    accountCurrencyId
      ? withAccounts([
          {
            seed: `${accountCurrencyId}-perps`,
            currencyId: accountCurrencyId,
            balance: 100_000_000,
          },
        ]).overrideInitialState
      : undefined,
  ),
});

function withBlacklistedTokens(tokenIds: string[]) {
  return {
    overrideInitialState: (state: State): State => ({
      ...state,
      settingsAssetManagement: { ...state.settingsAssetManagement, blacklistedTokenIds: tokenIds },
    }),
  };
}

describe("AssetDetail screen layout", () => {
  beforeEach(() => {
    mockUseCurrencyById.mockReset();
    mockUseCurrencyById.mockImplementation((id: string) => ({
      currency: findCryptoCurrencyById(id),
      loading: false,
      error: undefined,
    }));
    mockIsCurrencyAvailable.mockReturnValue(false);
    mockIsAcceptedCurrency.mockReturnValue(false);
    setAvailability();
    // Default passthrough: the receive network list resolves to the market fallback.
    mockedUseReceiveNetworkLedgerIds.mockImplementation(
      ({ fallbackLedgerIds }) => fallbackLedgerIds ?? [],
    );
  });

  it("renders all section placeholders and BalanceGraph", () => {
    render(<AssetDetailTestNavigator />);

    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceGraph)).toBeVisible();
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.marketStats)).toBeVisible();
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.coinOptionsTrailing)).toBeVisible();
    expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.transactions)).toBeNull();
  });

  it("hides balance details when there are no accounts", () => {
    render(<AssetDetailTestNavigator />);
    expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeNull();
  });

  it("renders balance details with transfer button when accounts exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(2));
    await waitFor(() =>
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeVisible(),
    );
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.totalBalance)).toBeVisible();
    const transferButton = screen.getByTestId(ASSET_DETAIL_TEST_IDS.transferButton);
    expect(transferButton).toBeVisible();
    expect(screen.getByText("Total balance")).toBeVisible();
    expect(within(transferButton).getByText("Transfer")).toBeVisible();
  });

  it("opens the transfer drawer on the asset detail screen when the transfer button is pressed", async () => {
    const { user } = render(<AssetDetailTestNavigator />, withBtcAccounts(2));

    const transferButton = await screen.findByTestId(ASSET_DETAIL_TEST_IDS.transferButton);
    await user.press(transferButton);

    await waitFor(() => {
      expect(screen.getByTestId(QUICK_ACTIONS_TEST_IDS.transferDrawer.container)).toBeVisible();
    });
  });

  it("renders the BalanceGraph chart", () => {
    render(<AssetDetailTestNavigator />);

    // While market data is loading, the header is rendered as a skeleton (no
    // "Market price" text). The chart container is still mounted.
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.chart)).toBeVisible();
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeVisible();
  });

  it("hides the addresses section when there are no accounts", () => {
    render(<AssetDetailTestNavigator />);

    expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeNull();
  });

  it("renders the addresses section when accounts exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(2));

    await waitFor(() => expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible());
    const section = screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses);
    expect(within(section).getByText("Accounts")).toBeVisible();
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addAccount)).toBeVisible();
    expect(screen.getByText("Add")).toBeVisible();
  });

  it("hides the See all addresses button when 5 or fewer accounts exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(5));

    await waitFor(() => expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible());
    expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.seeAllAddresses)).toBeNull();
  });

  it("does not render the addresses count when 5 or fewer accounts exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(5));

    await waitFor(() => expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible());
    expect(screen.queryByText("(5)")).toBeNull();
  });

  it("caps the addresses preview at 5 items and shows See all when 6+ accounts exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(6));

    await waitFor(() =>
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.seeAllAddresses)).toBeVisible(),
    );
    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible();
    expect(screen.getByText("See all")).toBeVisible();
  });

  it("renders the total addresses count next to the title when 6+ accounts exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(8));

    await waitFor(() => expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible());
    const header = screen.getByTestId(ASSET_DETAIL_TEST_IDS.addressesHeader);
    expect(within(header).getByText("(8)")).toBeVisible();
  });

  describe("empty accounts", () => {
    it("renders the addresses section when only an empty account exists", async () => {
      render(
        <AssetDetailTestNavigator />,
        withAccounts([{ seed: "bitcoin-empty-0", currencyId: "bitcoin", balance: 0 }]),
      );

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible(),
      );
    });

    it("includes empty accounts alongside funded ones in the addresses count", async () => {
      render(
        <AssetDetailTestNavigator />,
        withAccounts([
          { seed: "bitcoin-funded-0", currencyId: "bitcoin", balance: 100_000_000 },
          { seed: "bitcoin-funded-1", currencyId: "bitcoin", balance: 100_000_000 },
          { seed: "bitcoin-funded-2", currencyId: "bitcoin", balance: 100_000_000 },
          { seed: "bitcoin-empty-0", currencyId: "bitcoin", balance: 0 },
          { seed: "bitcoin-empty-1", currencyId: "bitcoin", balance: 0 },
          { seed: "bitcoin-empty-2", currencyId: "bitcoin", balance: 0 },
        ]),
      );

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.addresses)).toBeVisible(),
      );
      const header = screen.getByTestId(ASSET_DETAIL_TEST_IDS.addressesHeader);
      expect(within(header).getByText("(6)")).toBeVisible();
    });
  });

  it("hides the transactions section when there are no operations", () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(2, 0));

    expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.transactions)).toBeNull();
  });

  it("renders the transactions section when operations exist", async () => {
    render(<AssetDetailTestNavigator />, withBtcAccounts(1, 5));

    await waitFor(() =>
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.transactions)).toBeVisible(),
    );
    expect(screen.getByText("Transaction history")).toBeVisible();
  });

  describe("floating bar CTAs", () => {
    it("shows Buy + Swap in the footer and hides graph Receive when the asset has an account", () => {
      setAvailability({ availableOnBuy: true, availableOnSwap: true });

      render(
        <AssetDetailTestNavigator />,
        withAccounts([{ seed: "btc-0", currencyId: "bitcoin", balance: 1000 }]),
      );

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.ctas)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.buyButton)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.swapButton)).toBeVisible();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.footerReceiveButton)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.fallbackBanner)).toBeNull();
    });

    it("shows Buy + Swap in the footer and Receive in the graph when the asset has no account", () => {
      setAvailability({ availableOnBuy: true, availableOnSwap: true });

      render(<AssetDetailTestNavigator />);

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.buyButton)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.swapButton)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeVisible();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.footerReceiveButton)).toBeNull();
    });

    it("shows graph Receive and the fallback banner when supported but neither buyable nor swappable", () => {
      setAvailability({ availableOnBuy: false, availableOnSwap: false });

      render(<AssetDetailTestNavigator />);

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeVisible();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.footerReceiveButton)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.buyButton)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.swapButton)).toBeNull();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.fallbackBanner)).toBeVisible();
      expect(screen.getByText("Swap and Buy are not supported for this asset.")).toBeVisible();
    });

    it("hides every CTA and the banner when the currency is not supported (view-only)", () => {
      setAvailability({
        isCurrencySupported: false,
        availableOnBuy: false,
        availableOnSwap: false,
      });

      render(
        <AssetDetailTestNavigator />,
        withAccounts([{ seed: "btc-0", currencyId: "bitcoin", balance: 1000 }]),
      );

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.ctas)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.footerReceiveButton)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeNull();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.fallbackBanner)).toBeNull();
    });

    it("shows the BalanceGraph Receive when the asset has no account and no footer CTA", () => {
      setAvailability({ availableOnBuy: false, availableOnSwap: false });

      render(<AssetDetailTestNavigator />);

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeVisible();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.footerReceiveButton)).toBeNull();
    });

    it("shows the BalanceGraph Receive when the footer shows Swap and only another asset has an account", () => {
      setAvailability({ availableOnSwap: true });

      render(
        <AssetDetailTestNavigator />,
        withAccounts([{ seed: "eth-0", currencyId: "ethereum", balance: 500 }]),
      );

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.swapButton)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeVisible();
      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.footerReceiveButton)).toBeNull();
    });

    it("hides the BalanceGraph Receive when the asset account exists without funds", () => {
      setAvailability({ availableOnBuy: true, availableOnSwap: true });

      render(
        <AssetDetailTestNavigator />,
        withAccounts([{ seed: "btc-0", currencyId: "bitcoin", balance: 0 }]),
      );

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.receiveButton)).toBeNull();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.ctas)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.buyButton)).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.swapButton)).toBeVisible();
    });
  });

  describe("hidden asset banner", () => {
    it("does not render the banner when the asset is not hidden", () => {
      render(<AssetDetailTestNavigator />);

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.hiddenAssetBanner)).toBeNull();
    });

    it("renders the banner when the asset is blacklisted", () => {
      render(<AssetDetailTestNavigator />, withBlacklistedTokens(["bitcoin"]));

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.hiddenAssetBanner)).toBeVisible();
      expect(screen.getByText("This asset is hidden from your portfolio.")).toBeVisible();
      expect(screen.getByText("Show asset")).toBeVisible();
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.hiddenAssetBannerShowAsset)).toBeVisible();
    });

    it("hides the banner and unhides the asset when Show asset is pressed", async () => {
      const { user, store } = render(
        <AssetDetailTestNavigator />,
        withBlacklistedTokens(["bitcoin"]),
      );

      const showAssetButton = await screen.findByTestId(
        ASSET_DETAIL_TEST_IDS.hiddenAssetBannerShowAsset,
      );
      await user.press(showAssetButton);

      await waitFor(() =>
        expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.hiddenAssetBanner)).toBeNull(),
      );
      expect(store.getState().settingsAssetManagement.blacklistedTokenIds).not.toContain("bitcoin");
    });
  });

  describe("borrow CTA", () => {
    const BORROW_CTA = "asset-detail-borrow-cta";
    const USDC = "ethereum/erc20/usd__coin";
    const withBorrow = (
      markets: Record<string, string[]>,
      { borrowMarketsEnabled = true, balance = 100_000_000 } = {},
    ) => ({
      overrideInitialState: withFlagOverrides(
        {
          ptxBorrowLiveApp: { enabled: true, params: { manifest_id: "borrow" } },
          borrowMarkets: { enabled: borrowMarketsEnabled, params: { markets } },
        },
        withAccounts([{ seed: "bitcoin-borrow", currencyId: "bitcoin", balance }])
          .overrideInitialState,
      ),
    });

    it("shows the collateral CTA when the funded asset is a borrow collateral", async () => {
      render(<AssetDetailTestNavigator />, withBorrow({ [USDC]: ["bitcoin"] }));

      const cta = await screen.findByTestId(BORROW_CTA);
      expect(within(cta).getByText("Crypto Loan")).toBeVisible();
      expect(within(cta).getByText("Borrow stablecoins")).toBeVisible();
      expect(within(cta).getByText("Borrow at competitive rates")).toBeVisible();
      expect(within(cta).getByText("Explore")).toBeVisible();
      expect(within(cta).getAllByRole("button")).toHaveLength(1);
    });

    it("shows the loan CTA titled with the ticker when the funded asset is a borrowable stablecoin", async () => {
      render(
        <AssetDetailTestNavigator />,
        withBorrow({ bitcoin: ["ethereum/erc20/wrapped_bitcoin"] }),
      );

      const cta = await screen.findByTestId(BORROW_CTA);
      expect(within(cta).getByText("Borrow BTC")).toBeVisible();
    });

    it("hides the CTA when the asset balance is zero", async () => {
      render(<AssetDetailTestNavigator />, withBorrow({ [USDC]: ["bitcoin"] }, { balance: 0 }));

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeVisible(),
      );
      expect(screen.queryByTestId(BORROW_CTA)).toBeNull();
    });

    it("hides the CTA when the asset is not in the borrow markets", async () => {
      render(
        <AssetDetailTestNavigator />,
        withBorrow({ [USDC]: ["ethereum/erc20/wrapped_bitcoin"] }),
      );

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeVisible(),
      );
      expect(screen.queryByTestId(BORROW_CTA)).toBeNull();
    });

    it("hides the CTA when the borrowMarkets flag is disabled", async () => {
      render(
        <AssetDetailTestNavigator />,
        withBorrow({ [USDC]: ["bitcoin"] }, { borrowMarketsEnabled: false }),
      );

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeVisible(),
      );
      expect(screen.queryByTestId(BORROW_CTA)).toBeNull();
    });

    it("tracks the impression and opens the Borrow deposit flow on Explore", async () => {
      const { user } = render(<AssetDetailTestNavigator />, withBorrow({ [USDC]: ["bitcoin"] }));

      const cta = await screen.findByTestId(BORROW_CTA);
      const borrowTracking = {
        flow: "borrow",
        page: "Asset Detail",
        currency: "bitcoin",
        role: "collateral",
      };
      expect(track).toHaveBeenCalledWith(
        "banner_impression",
        { banner: "borrow_asset_cta", ...borrowTracking },
        { mandatory: undefined },
      );

      await user.press(within(cta).getByRole("button"));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "borrow_asset_cta",
        ...borrowTracking,
      });
      const routeParams = JSON.parse(
        String((await screen.findByTestId("borrow-route-params")).props.children),
      );
      expect(routeParams).toEqual({
        screen: ScreenName.Borrow,
        params: {
          source: "asset_page",
          intent: "deposit",
          collateralCurrencyId: "bitcoin",
          openId: expect.any(String),
        },
      });
    });
  });

  describe("perps CTA", () => {
    const PERPS_CTA = "asset-detail-perps-cta";
    it("shows the banner on a held supported asset", async () => {
      render(<AssetDetailTestNavigator />, withPerps({ accountCurrencyId: "bitcoin" }));

      const cta = await screen.findByTestId(PERPS_CTA);
      expect(within(cta).getByText("Perpetuals")).toBeVisible();
      expect(within(cta).getByText("Trade with leverage")).toBeVisible();
      expect(within(cta).getByText("Go long, go short with up to 40x")).toBeVisible();
    });

    it("shows the banner on an unheld supported asset", async () => {
      render(<AssetDetailTestNavigator />, withPerps());

      expect(await screen.findByTestId(PERPS_CTA)).toBeVisible();
    });

    it("hides the banner on an unsupported asset", async () => {
      render(
        <AssetDetailTestNavigator params={{ currencyId: "litecoin" }} />,
        withPerps({ accountCurrencyId: "litecoin" }),
      );

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeVisible(),
      );
      expect(screen.queryByTestId(PERPS_CTA)).toBeNull();
    });

    it("hides the banner when the entry points services flag is disabled", async () => {
      render(
        <AssetDetailTestNavigator />,
        withPerps({ entryPointsEnabled: false, accountCurrencyId: "bitcoin" }),
      );

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceDetails)).toBeVisible(),
      );
      expect(screen.queryByTestId(PERPS_CTA)).toBeNull();
    });

    it("tracks the press and opens the perps live app", async () => {
      const { user } = render(
        <AssetDetailTestNavigator />,
        withPerps({ accountCurrencyId: "bitcoin" }),
      );

      const cta = await screen.findByTestId(PERPS_CTA);
      await user.press(within(cta).getByRole("button"));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "perps",
        page: "Asset",
        asset: "bitcoin",
      });
      const routeParams = JSON.parse(
        String((await screen.findByTestId("perps-route-params")).props.children),
      );
      expect(routeParams).toEqual({ screen: ScreenName.PerpsTab });
    });
  });

  describe("Robinhood stock disclaimer banner", () => {
    const ROBINHOOD_ONLY_LEDGER_IDS = [
      "robinhood_testnet/erc20/amd_0x71178bac73cbeb415514eb542a8995b82669778d",
    ];
    // Enables the flag and funds the asset, so only the Robinhood-exclusivity gate is exercised.
    const enableDisclaimer = () => ({
      overrideInitialState: withFlagOverrides(
        { llRobinhoodDisclaimer: { enabled: true } },
        withBtcAccounts(1).overrideInitialState,
      ),
    });

    it("shows the disclaimer banner when the flag is on, the balance is positive and the asset is exclusive to a Robinhood chain", async () => {
      mockedUseReceiveNetworkLedgerIds.mockReturnValue(ROBINHOOD_ONLY_LEDGER_IDS);

      render(<AssetDetailTestNavigator />, enableDisclaimer());

      await waitFor(() =>
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.stockDisclaimerBanner)).toBeVisible(),
      );
      expect(
        screen.getByText("Total balance does not include dividends or stock splits."),
      ).toBeVisible();
    });

    it("hides the disclaimer banner for a multi-network asset that also lives on Robinhood", () => {
      mockedUseReceiveNetworkLedgerIds.mockReturnValue([
        "ethereum/erc20/weth_0x0bd7d308f8e1639fab988df18a8011f41eacad73",
        "robinhood/erc20/weth_0x0bd7d308f8e1639fab988df18a8011f41eacad73",
      ]);

      render(<AssetDetailTestNavigator />, enableDisclaimer());

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.stockDisclaimerBanner)).toBeNull();
    });

    it("hides the disclaimer banner for a standard single-chain asset", () => {
      mockedUseReceiveNetworkLedgerIds.mockReturnValue(["bitcoin"]);

      render(<AssetDetailTestNavigator />, enableDisclaimer());

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.stockDisclaimerBanner)).toBeNull();
    });

    it("hides the disclaimer banner when the flag is off, even for a Robinhood-exclusive asset", () => {
      mockedUseReceiveNetworkLedgerIds.mockReturnValue(ROBINHOOD_ONLY_LEDGER_IDS);

      render(<AssetDetailTestNavigator />);

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.stockDisclaimerBanner)).toBeNull();
    });

    it("hides the disclaimer banner when the asset has no balance", () => {
      mockedUseReceiveNetworkLedgerIds.mockReturnValue(ROBINHOOD_ONLY_LEDGER_IDS);

      render(<AssetDetailTestNavigator />, {
        overrideInitialState: withFlagOverrides({ llRobinhoodDisclaimer: { enabled: true } }),
      });

      expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.stockDisclaimerBanner)).toBeNull();
    });
  });

  describe("geo restriction banner", () => {
    const restrictedAdiAccount = () => ({
      overrideInitialState: (state: State): State => ({
        ...state,
        accounts: {
          ...state.accounts,
          active: [
            {
              ...genAccount("adi-restricted", { currency: getCryptoCurrencyById("adi") }),
              readiness: { ready: false, reason: "geoRestricted" },
            },
          ],
        },
      }),
    });

    it("shows the banner when an account of the asset is restricted", async () => {
      mockUseCurrencyById.mockImplementation((id: string) => ({
        currency: findCryptoCurrencyById(id),
        loading: false,
        error: undefined,
      }));

      render(<AssetDetailTestNavigator params={{ currencyId: "adi" }} />, restrictedAdiAccount());

      await waitFor(() =>
        expect(
          screen.getByTestId(`${ASSET_DETAIL_TEST_IDS.geoRestrictionBanner}-geoRestricted`),
        ).toBeVisible(),
      );
      expect(screen.getByText("Limited availability")).toBeVisible();
    });

    it("opens the ADI support article from Learn more", async () => {
      const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
      mockUseCurrencyById.mockImplementation((id: string) => ({
        currency: findCryptoCurrencyById(id),
        loading: false,
        error: undefined,
      }));

      const { user } = render(
        <AssetDetailTestNavigator params={{ currencyId: "adi" }} />,
        restrictedAdiAccount(),
      );

      const banner = await screen.findByTestId(
        `${ASSET_DETAIL_TEST_IDS.geoRestrictionBanner}-geoRestricted`,
      );
      await user.press(within(banner).getByText("Learn more"));

      expect(openURL).toHaveBeenCalledWith("https://support.ledger.com/article/adi-chain");
      openURL.mockRestore();
    });

    it("hides the banner when the asset accounts are ready", () => {
      render(<AssetDetailTestNavigator />, withBtcAccounts(1));

      expect(
        screen.queryByTestId(`${ASSET_DETAIL_TEST_IDS.geoRestrictionBanner}-geoRestricted`),
      ).toBeNull();
    });
  });

  describe("market-origin navigation (marketState)", () => {
    it("renders the screen when navigated from Market with a marketState hint", async () => {
      render(
        <AssetDetailTestNavigator
          params={{
            currencyId: "binancecoin",
            source: "market_banner",
            marketState: { id: "binancecoin", ledgerIds: ["bsc"] },
          }}
        />,
      );

      await waitFor(() => {
        expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      });
      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.balanceGraph)).toBeVisible();
    });

    it.each(["deeplink_asset", "deeplink_market"])(
      "redirects a missing token %s deeplink to Market",
      async source => {
        const tokenId = "ethereum/erc20/does_not_exist";
        mockUseCurrencyById.mockReturnValue({
          currency: undefined,
          loading: false,
          error: undefined,
        });

        renderWithReactQuery(
          <AssetDetailTestNavigator
            params={{
              currencyId: tokenId,
              source,
              marketState: { id: tokenId, ledgerIds: [tokenId] },
            }}
          />,
        );

        await waitFor(() =>
          expect(screen.getByTestId(MARKET_SCREEN_TEST_IDS.screen)).toBeVisible(),
        );
        expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeNull();
      },
    );

    it("keeps a valid token deeplink on Asset Detail", () => {
      const token = {
        type: "TokenCurrency",
        id: "ethereum/erc20/usd-tether" as TokenCurrency["id"],
        parentCurrencyId: "ethereum" as TokenCurrency["parentCurrencyId"],
        contractAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
        tokenType: "erc20",
        name: "Tether USD",
        ticker: "USDT",
        units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
      } satisfies TokenCurrency;
      mockUseCurrencyById.mockReturnValue({
        currency: token,
        loading: false,
        error: undefined,
      });

      render(
        <AssetDetailTestNavigator
          params={{
            currencyId: token.id,
            source: "deeplink_asset",
            marketState: { id: token.id, ledgerIds: [token.id] },
          }}
        />,
      );

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      expect(screen.queryByTestId(MARKET_SCREEN_TEST_IDS.screen)).toBeNull();
    });

    it("keeps Asset Detail visible while the token lookup is loading", () => {
      const tokenId = "ethereum/erc20/loading";
      mockUseCurrencyById.mockReturnValue({
        currency: undefined,
        loading: true,
        error: undefined,
      });

      render(
        <AssetDetailTestNavigator
          params={{
            currencyId: tokenId,
            source: "deeplink_asset",
            marketState: { id: tokenId, ledgerIds: [tokenId] },
          }}
        />,
      );

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      expect(screen.queryByTestId(MARKET_SCREEN_TEST_IDS.screen)).toBeNull();
    });

    it("keeps the Asset Detail screen on token lookup errors", () => {
      const tokenId = "ethereum/erc20/unavailable";
      mockUseCurrencyById.mockReturnValue({
        currency: undefined,
        loading: false,
        error: new Error("CAL unavailable"),
      });

      render(
        <AssetDetailTestNavigator
          params={{
            currencyId: tokenId,
            source: "deeplink_market",
            marketState: { id: tokenId, ledgerIds: [tokenId] },
          }}
        />,
      );

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      expect(screen.queryByTestId(MARKET_SCREEN_TEST_IDS.screen)).toBeNull();
    });

    it("keeps market-only assets on Asset Detail outside deeplinks", () => {
      mockUseCurrencyById.mockReturnValue({
        currency: undefined,
        loading: false,
        error: undefined,
      });

      render(
        <AssetDetailTestNavigator
          params={{
            currencyId: "market-only-asset",
            source: "market_banner",
            marketState: { id: "market-only-asset" },
          }}
        />,
      );

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      expect(screen.queryByTestId(MARKET_SCREEN_TEST_IDS.screen)).toBeNull();
    });
  });
});

const renderBitcoinPage = (options?: Parameters<typeof render>[1]) =>
  render(
    <AssetDetailTestNavigator
      params={{ currencyId: "bitcoin", marketState: { id: "bitcoin", ledgerIds: ["bitcoin"] } }}
    />,
    options,
  );

const SOLANA_PARAMS: NavigatorParams = {
  currencyId: "solana",
  marketState: { id: "solana", ledgerIds: ["solana"] },
};

function AssetSwitchHost() {
  const navigation = useNavigation();
  return (
    <>
      <Pressable
        testID="switch-to-solana"
        onPress={() =>
          navigation.setParams({ screen: ScreenName.AssetDetail, params: SOLANA_PARAMS } as never)
        }
      >
        <Text>switch</Text>
      </Pressable>
      <AssetDetailNavigator />
    </>
  );
}

function SwitchableAssetDetailTestNavigator() {
  return (
    <NotificationsPromptProvider>
      <Stack.Navigator id={BASE_NAVIGATOR_ID}>
        <Stack.Screen
          name={NavigatorName.AssetDetail}
          component={AssetSwitchHost}
          initialParams={{
            screen: ScreenName.AssetDetail,
            params: {
              currencyId: "bitcoin",
              marketState: { id: "bitcoin", ledgerIds: ["bitcoin"] },
            },
          }}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NotificationsPromptProvider>
  );
}

const serveSolanaMarkets = (reply: "pending" | "failing") => {
  let open = () => {};
  const gate = new Promise<void>(resolve => {
    open = resolve;
  });
  server.use(
    http.get("https://countervalues.live.ledger.com/v3/markets", async ({ request }) => {
      const params = new URL(request.url).searchParams;
      const requestedIds = [params.get("ledgerIds"), params.get("ids")].join(",").split(",");
      if (!requestedIds.includes("solana")) return undefined;
      if (reply === "failing") return HttpResponse.json({ error: "failed" }, { status: 500 });
      await gate;
      return undefined;
    }),
  );
  return open;
};

describe("AssetDetail news and about sections", () => {
  const CVS = "https://countervalues.live.ledger.com/v3";
  const NEWS_ID = "asset-detail-news";
  const ABOUT_ID = "asset-detail-about";
  const BITCOIN_ABOUT = "Bitcoin is a currency.";
  const SOLANA_ABOUT = "Solana is a high-throughput blockchain.";
  const BITCOIN_NEWS = "Spot ETF inflows hit a monthly high";
  const SOLANA_NEWS = "Validators approve the new client release";
  const SOURCE_NOTE = "Market data is provided by CoinGecko.";
  const assetNewsEnabled = {
    overrideInitialState: withFlagOverrides({ assetNews: { enabled: true } }),
  };

  type Reply = { body: JsonBodyType; status?: number; gate?: Promise<void> };
  const requested = { about: [] as string[], news: [] as string[] };

  const aboutOf = (description: string): Reply => ({
    body: { description, links: { website: ["https://example.org"] } },
  });
  const newsOf = (title: string): Reply => ({
    body: [
      {
        title,
        url: "https://www.theblock.co/",
        source: "The Block",
        publishedAt: new Date().toISOString(),
        imageUrl: "https://picsum.photos/seed/ll-news-1/160/160",
      },
    ],
  });
  const failure: Reply = { body: { error: "failed" }, status: 500 };

  const serveAssetInfo = ({
    about,
    news,
  }: {
    about: Record<string, Reply>;
    news: Record<string, Reply>;
  }) => {
    const answer = async (replies: Record<string, Reply>, id: string) => {
      const reply = replies[id] ?? failure;
      await reply.gate;
      return HttpResponse.json(reply.body, { status: reply.status ?? 200 });
    };
    server.use(
      http.get(`${CVS}/currencies`, ({ request }) => {
        const id = new URL(request.url).searchParams.get("id") ?? "";
        requested.about.push(id);
        return answer(about, id);
      }),
      http.get(`${CVS}/markets/news/:id`, ({ params }) => {
        const id = String(params.id);
        requested.news.push(id);
        return answer(news, id);
      }),
    );
  };

  const withGate = (reply: Reply) => {
    let open = () => {};
    const gate = new Promise<void>(resolve => {
      open = resolve;
    });
    return { reply: { ...reply, gate }, open };
  };

  const settle = async () => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100);
    });
  };

  const waitForRequests = (assetId: string) =>
    waitFor(() => {
      expect(requested.about).toContain(assetId);
      expect(requested.news).toContain(assetId);
    });

  beforeEach(() => {
    jest.mocked(trackPage).mockClear();
    requested.about = [];
    requested.news = [];
    mockUseCurrencyById.mockReset();
    mockUseCurrencyById.mockImplementation((id: string) => ({
      currency: findCryptoCurrencyById(id),
      loading: false,
      error: undefined,
    }));
    mockIsCurrencyAvailable.mockReturnValue(false);
    mockIsAcceptedCurrency.mockReturnValue(false);
    setAvailability();
    mockedUseReceiveNetworkLedgerIds.mockImplementation(
      ({ fallbackLedgerIds }) => fallbackLedgerIds ?? [],
    );
  });

  it("shows both sections when the flag is on and the data is available", async () => {
    serveAssetInfo({
      about: { bitcoin: aboutOf(BITCOIN_ABOUT) },
      news: { bitcoin: newsOf(BITCOIN_NEWS) },
    });

    renderBitcoinPage(assetNewsEnabled);

    expect(await screen.findByTestId(ABOUT_ID)).toBeVisible();
    expect(await screen.findByTestId(NEWS_ID)).toBeVisible();
    expect(screen.getByText(new RegExp(BITCOIN_ABOUT))).toBeVisible();
    expect(screen.getByText(BITCOIN_NEWS)).toBeVisible();
  });

  it("moves the CoinGecko source note to the page footer when the flag is on", async () => {
    serveAssetInfo({
      about: { bitcoin: aboutOf(BITCOIN_ABOUT) },
      news: { bitcoin: newsOf(BITCOIN_NEWS) },
    });

    renderBitcoinPage(assetNewsEnabled);

    const footer = await screen.findByTestId(ASSET_DETAIL_TEST_IDS.marketDataSource);
    expect(footer).toHaveTextContent(SOURCE_NOTE);
    expect(screen.getAllByText(SOURCE_NOTE)).toHaveLength(1);
  });

  it("keeps the CoinGecko source note in market data when the flag is off", async () => {
    renderBitcoinPage();

    expect(await screen.findByText(SOURCE_NOTE)).toBeVisible();
    expect(screen.queryByTestId(ASSET_DETAIL_TEST_IDS.marketDataSource)).toBeNull();
  });

  it("sends Page Asset once with the news and about properties", async () => {
    serveAssetInfo({
      about: { bitcoin: aboutOf(BITCOIN_ABOUT) },
      news: { bitcoin: newsOf(BITCOIN_NEWS) },
    });

    renderBitcoinPage(assetNewsEnabled);
    expect(await screen.findByTestId(NEWS_ID)).toBeVisible();
    await settle();

    const assetPageViews = jest
      .mocked(trackPage)
      .mock.calls.filter(([page]) => page.category === "Asset");
    expect(assetPageViews).toHaveLength(1);
    expect(assetPageViews[0][0].props).toMatchObject({
      newsCount: 1,
      hasDescription: true,
      hasLinks: true,
    });
  });

  it("sends Page Asset with no news property when the flag is off", async () => {
    renderBitcoinPage();
    await waitFor(() => expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible());
    await settle();

    const assetPageViews = jest
      .mocked(trackPage)
      .mock.calls.filter(([page]) => page.category === "Asset");
    expect(assetPageViews).toHaveLength(1);
    expect(assetPageViews[0][0].props).not.toHaveProperty("newsCount");
  });

  it("shows neither section nor requests them when the flag is off", async () => {
    serveAssetInfo({
      about: { bitcoin: aboutOf(BITCOIN_ABOUT) },
      news: { bitcoin: newsOf(BITCOIN_NEWS) },
    });

    renderBitcoinPage();

    await waitFor(() => expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible());
    await settle();
    expect(screen.queryByTestId(ABOUT_ID)).toBeNull();
    expect(screen.queryByTestId(NEWS_ID)).toBeNull();
    expect(requested).toEqual({ about: [], news: [] });
  });

  it("hides the news only when the news request returns a 404", async () => {
    serveAssetInfo({
      about: { bitcoin: aboutOf(BITCOIN_ABOUT) },
      news: { bitcoin: { body: { error: "not found" }, status: 404 } },
    });

    renderBitcoinPage(assetNewsEnabled);

    expect(await screen.findByTestId(ABOUT_ID)).toBeVisible();
    await waitForRequests("bitcoin");
    await settle();
    expect(screen.queryByTestId(NEWS_ID)).toBeNull();
  });

  it("shows neither section when both requests fail", async () => {
    serveAssetInfo({ about: { bitcoin: failure }, news: { bitcoin: failure } });

    renderBitcoinPage(assetNewsEnabled);
    await waitForRequests("bitcoin");
    await settle();

    expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
    expect(screen.queryByTestId(ABOUT_ID)).toBeNull();
    expect(screen.queryByTestId(NEWS_ID)).toBeNull();
  });

  it("hides about when the asset has no description and no link", async () => {
    serveAssetInfo({
      about: { bitcoin: { body: { id: "bitcoin" } } },
      news: { bitcoin: newsOf(BITCOIN_NEWS) },
    });

    renderBitcoinPage(assetNewsEnabled);

    expect(await screen.findByTestId(NEWS_ID)).toBeVisible();
    await waitForRequests("bitcoin");
    await settle();
    expect(screen.queryByTestId(ABOUT_ID)).toBeNull();
  });

  it("hides about when its only link is not https", async () => {
    serveAssetInfo({
      about: { bitcoin: { body: { links: { website: ["http://stacks.co/"] } } } },
      news: { bitcoin: { body: [] } },
    });

    renderBitcoinPage(assetNewsEnabled);
    await waitForRequests("bitcoin");
    await settle();

    expect(screen.queryByTestId(ABOUT_ID)).toBeNull();
    expect(screen.queryByTestId(NEWS_ID)).toBeNull();
  });

  describe("when the displayed asset changes on the mounted screen", () => {
    const renderSwitchableBitcoinPage = async () => {
      const view = render(<SwitchableAssetDetailTestNavigator />, assetNewsEnabled);
      expect(await screen.findByText(BITCOIN_NEWS)).toBeVisible();
      return view;
    };

    it("removes the previous asset sections while the new asset loads, then shows the new ones", async () => {
      const solanaAbout = withGate(aboutOf(SOLANA_ABOUT));
      const solanaNews = withGate(newsOf(SOLANA_NEWS));
      serveAssetInfo({
        about: { bitcoin: aboutOf(BITCOIN_ABOUT), solana: solanaAbout.reply },
        news: { bitcoin: newsOf(BITCOIN_NEWS), solana: solanaNews.reply },
      });
      const { user } = await renderSwitchableBitcoinPage();

      await user.press(screen.getByTestId("switch-to-solana"));
      await waitForRequests("solana");
      await settle();

      expect(screen.queryByText(new RegExp(BITCOIN_ABOUT))).toBeNull();
      expect(screen.queryByText(BITCOIN_NEWS)).toBeNull();
      expect(screen.queryByTestId(ABOUT_ID)).toBeNull();
      expect(screen.queryByTestId(NEWS_ID)).toBeNull();

      solanaAbout.open();
      solanaNews.open();

      expect(await screen.findByText(new RegExp(SOLANA_ABOUT))).toBeVisible();
      expect(await screen.findByText(SOLANA_NEWS)).toBeVisible();
      expect(screen.queryByText(new RegExp(BITCOIN_ABOUT))).toBeNull();
      expect(screen.queryByText(BITCOIN_NEWS)).toBeNull();
    });

    it("does not keep the previous asset sections while the market request of the new asset is pending", async () => {
      serveAssetInfo({
        about: { bitcoin: aboutOf(BITCOIN_ABOUT), solana: aboutOf(SOLANA_ABOUT) },
        news: { bitcoin: newsOf(BITCOIN_NEWS), solana: newsOf(SOLANA_NEWS) },
      });
      const { user } = await renderSwitchableBitcoinPage();
      const openSolanaMarkets = serveSolanaMarkets("pending");

      await user.press(screen.getByTestId("switch-to-solana"));
      await settle();

      expect(screen.queryByText(new RegExp(BITCOIN_ABOUT))).toBeNull();
      expect(screen.queryByText(BITCOIN_NEWS)).toBeNull();

      openSolanaMarkets();
      await settle();

      expect(screen.queryByText(new RegExp(BITCOIN_ABOUT))).toBeNull();
      expect(screen.queryByText(BITCOIN_NEWS)).toBeNull();
    });

    it("does not keep the previous asset sections when the market request of the new asset fails", async () => {
      serveAssetInfo({
        about: { bitcoin: aboutOf(BITCOIN_ABOUT), solana: aboutOf(SOLANA_ABOUT) },
        news: { bitcoin: newsOf(BITCOIN_NEWS), solana: newsOf(SOLANA_NEWS) },
      });
      const { user } = await renderSwitchableBitcoinPage();
      serveSolanaMarkets("failing");

      await user.press(screen.getByTestId("switch-to-solana"));
      await settle();

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      expect(screen.queryByText(new RegExp(BITCOIN_ABOUT))).toBeNull();
      expect(screen.queryByText(BITCOIN_NEWS)).toBeNull();
    });

    it("hides both sections when the requests of the new asset fail after the previous asset succeeded", async () => {
      serveAssetInfo({
        about: { bitcoin: aboutOf(BITCOIN_ABOUT), solana: failure },
        news: { bitcoin: newsOf(BITCOIN_NEWS), solana: failure },
      });
      const { user } = await renderSwitchableBitcoinPage();

      await user.press(screen.getByTestId("switch-to-solana"));
      await waitForRequests("solana");
      await settle();

      expect(screen.getByTestId(ASSET_DETAIL_TEST_IDS.screen)).toBeVisible();
      expect(screen.queryByText(new RegExp(BITCOIN_ABOUT))).toBeNull();
      expect(screen.queryByText(BITCOIN_NEWS)).toBeNull();
      expect(screen.queryByTestId(ABOUT_ID)).toBeNull();
      expect(screen.queryByTestId(NEWS_ID)).toBeNull();
    });
  });
});
