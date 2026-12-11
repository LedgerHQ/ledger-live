import { trackPage } from "@shared/analytics";
import React from "react";
import { FlatList } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import BigNumber from "bignumber.js";
import {
  countervaluesTestUserSettings,
  render,
  screen,
  waitFor,
  within,
} from "@tests/test-renderer";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { importCountervalues, pairId } from "@domain/entity-market-countervalues";
import { DetailedAllocation } from "../screens/AnalyticsMain/components/DetailedAllocation";
import { State } from "~/reducers/types";
import { genAccount } from "@ledgerhq/live-common/mock/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import {
  createFixtureAccount,
  createFixtureTokenAccount,
} from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";

const mockBitcoinCurrency = getCryptoCurrencyById("bitcoin");
const mockEthereumCurrency = getCryptoCurrencyById("ethereum");
const mockCardanoCurrency = getCryptoCurrencyById("cardano");

const createMockAccount = (currency: Account["currency"], id: string): Account =>
  genAccount(id, { currency, operationsSize: 0 });

const createMockEthAccountWithUSDC = (): Account => {
  const ethAccount = createFixtureAccount("01");
  const usdcSubAccount = createFixtureTokenAccount("01", usdcToken);
  return {
    ...ethAccount,
    subAccounts: [{ ...usdcSubAccount, parentId: ethAccount.id }],
  };
};

import { NavigatorName, ScreenName } from "~/const";

const mockNavigate = jest.fn();
const mockOnClose = jest.fn();

jest.mock("@ledgerhq/lumen-ui-rnative/visualization", () =>
  jest.requireActual("./mockLumenVisualization").createLumenVisualizationMock(),
);

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

describe("DetailedAllocation Integration Tests", () => {
  const mockStateWithAccounts = (state: State): State => {
    const btcAccount = createMockAccount(mockBitcoinCurrency, "btc-1");
    const ethAccount = createMockAccount(mockEthereumCurrency, "eth-1");
    const adaAccount = createMockAccount(mockCardanoCurrency, "ada-1");

    return {
      ...state,
      accounts: {
        ...state.accounts,
        active: [btcAccount, ethAccount, adaAccount],
      },
      settingsCurrency: { counterValue: "USD" },
    };
  };

  const mockStateWithNoAccounts = (state: State): State => ({
    ...state,
    accounts: {
      ...state.accounts,
      active: [],
    },
    settingsCurrency: { counterValue: "USD" },
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render with multiple accounts and display all currencies", async () => {
    render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
      overrideInitialState: mockStateWithAccounts,
    });

    expect(await screen.findByText("3")).toBeVisible();
    expect(screen.getByText(/Bitcoin/i)).toBeVisible();
    expect(screen.getByText(/Ethereum/i)).toBeVisible();
    expect(screen.getByText(/Cardano/i)).toBeVisible();
  });

  it("should handle empty accounts state", () => {
    render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
      overrideInitialState: mockStateWithNoAccounts,
    });

    expect(screen.getByText("0")).toBeVisible();
  });

  describe("order", () => {
    const usd = getFiatCurrencyByTicker("USD");
    const ONE_BTC = new BigNumber(10).pow(mockBitcoinCurrency.units[0].magnitude);
    const ONE_ETH = new BigNumber(10).pow(mockEthereumCurrency.units[0].magnitude);
    const ONE_ADA = new BigNumber(10).pow(mockCardanoCurrency.units[0].magnitude);

    const accountsHolding = (): Account[] => [
      { ...createMockAccount(mockBitcoinCurrency, "btc-1"), balance: ONE_BTC },
      { ...createMockAccount(mockEthereumCurrency, "eth-1"), balance: ONE_ETH },
      { ...createMockAccount(mockCardanoCurrency, "ada-1"), balance: ONE_ADA },
    ];

    const withRates =
      (rates: Record<string, number>) =>
      (state: State): State => ({
        ...state,
        accounts: { ...state.accounts, active: accountsHolding() },
        settingsCurrency: { counterValue: "USD" },
        countervalues: {
          ...state.countervalues,
          rates: importCountervalues(
            {
              status: {},
              [pairId({ from: mockBitcoinCurrency, to: usd })]: { latest: rates.bitcoin },
              [pairId({ from: mockEthereumCurrency, to: usd })]: { latest: rates.ethereum },
              [pairId({ from: mockCardanoCurrency, to: usd })]: { latest: rates.cardano },
            },
            countervaluesTestUserSettings,
          ),
        },
      });

    const renderedRowIds = () =>
      screen
        .getAllByTestId(/^detailed-allocation-row-/)
        .map(({ props }) => String(props.testID).replace("detailed-allocation-row-", ""));

    const renderedPercentages = () =>
      screen.getAllByText(/^\d+(\.\d+)?%$/).map(({ props }) => String(props.children));

    const renderedFiatValues = () =>
      screen
        .getAllByText(/^\$[\d,]+\.\d{2}$/)
        .map(({ props }) => String(props.children).replace(/\s/g, " "));

    it("should list the assets from the highest to the lowest value and share", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: withRates({ bitcoin: 100, ethereum: 3000, cardano: 1000 }),
      });

      await waitFor(() =>
        expect(renderedRowIds()).toEqual([
          mockEthereumCurrency.id,
          mockCardanoCurrency.id,
          mockBitcoinCurrency.id,
        ]),
      );
      expect(renderedPercentages()).toEqual(["73.17%", "24.39%", "2.44%"]);
      expect(renderedFiatValues()).toEqual(["$3,000.00", "$1,000.00", "$100.00"]);
    });

    it("should order assets of equal fiat value by name", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: withRates({ bitcoin: 1000, ethereum: 1000, cardano: 1000 }),
      });

      await waitFor(() =>
        expect(renderedRowIds()).toEqual([
          mockBitcoinCurrency.id,
          mockCardanoCurrency.id,
          mockEthereumCurrency.id,
        ]),
      );
    });
  });

  describe("segment selection", () => {
    const rowId = (id: string) => `detailed-allocation-row-${id}`;
    const segmentId = (id: string) => `detailed-allocation-segment-${id}`;

    it("should show the percentage and name in the center and dim the other assets", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(segmentId(mockBitcoinCurrency.id)));

      expect(screen.getByTestId("detailed-allocation-active-percent")).toHaveTextContent(
        /^\d+(\.\d+)?%$/,
      );
      expect(screen.getByTestId("detailed-allocation-active-name")).toHaveTextContent(
        mockBitcoinCurrency.name,
      );
      expect(screen.getByTestId(rowId(mockBitcoinCurrency.id))).not.toHaveStyle({ opacity: 0.4 });
      expect(screen.getByTestId(rowId(mockEthereumCurrency.id))).toHaveStyle({ opacity: 0.4 });
    });

    it("should go back to the asset count when the selected segment is pressed again", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(segmentId(mockBitcoinCurrency.id)));
      await user.press(screen.getByTestId(segmentId(mockBitcoinCurrency.id)));

      expect(screen.getByTestId("detailed-allocation-assets-count")).toBeVisible();
      expect(screen.getByTestId(rowId(mockEthereumCurrency.id))).not.toHaveStyle({ opacity: 0.4 });
    });

    it("should select another asset when a dimmed row is pressed", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(segmentId(mockBitcoinCurrency.id)));
      await user.press(screen.getByTestId(rowId(mockEthereumCurrency.id)));

      expect(screen.getByTestId("detailed-allocation-active-name")).toHaveTextContent(
        mockEthereumCurrency.name,
      );
      expect(screen.getByTestId(rowId(mockEthereumCurrency.id))).not.toHaveStyle({ opacity: 0.4 });
      expect(screen.getByTestId(rowId(mockBitcoinCurrency.id))).toHaveStyle({ opacity: 0.4 });
    });
  });

  describe("row selection", () => {
    const rowId = (id: string) => `detailed-allocation-row-${id}`;

    it("should select the asset in the donut when its row is pressed", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(rowId(mockBitcoinCurrency.id)));

      expect(screen.getByTestId("detailed-allocation-active-name")).toHaveTextContent(
        mockBitcoinCurrency.name,
      );
      expect(screen.getByTestId(rowId(mockEthereumCurrency.id))).toHaveStyle({ opacity: 0.4 });
    });

    it("should clear the selection when the selected row is pressed again", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(rowId(mockBitcoinCurrency.id)));
      await user.press(screen.getByTestId(rowId(mockBitcoinCurrency.id)));

      expect(screen.getByTestId("detailed-allocation-assets-count")).toBeVisible();
      expect(screen.getByTestId(rowId(mockEthereumCurrency.id))).not.toHaveStyle({ opacity: 0.4 });
    });
  });

  describe("center of the donut", () => {
    const segmentId = (id: string) => `detailed-allocation-segment-${id}`;

    it("should open the asset detail when the selected asset in the center is pressed", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(segmentId(mockBitcoinCurrency.id)));
      await user.press(screen.getByTestId("detailed-allocation-active-center"));

      expect(mockOnClose).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.AssetDetail, {
        screen: ScreenName.AssetDetail,
        params: {
          currencyId: mockBitcoinCurrency.id,
          source: "detailed_allocation",
        },
      });
    });

    it("should keep showing the selected asset while it navigates", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithAccounts,
      });

      await user.press(await screen.findByTestId(segmentId(mockBitcoinCurrency.id)));
      await user.press(screen.getByTestId("detailed-allocation-active-center"));

      expect(screen.getByTestId("detailed-allocation-active-name")).toHaveTextContent(
        mockBitcoinCurrency.name,
      );
      expect(screen.queryByTestId("detailed-allocation-assets-count")).toBeNull();
    });
  });

  describe("small values", () => {
    const usd = getFiatCurrencyByTicker("USD");
    const litecoin = getCryptoCurrencyById("litecoin");
    const oneCoin = (currency: Account["currency"]) =>
      new BigNumber(10).pow(currency.units[0].magnitude);
    const rowId = (id: string) => `detailed-allocation-row-${id}`;
    const segmentId = (id: string) => `detailed-allocation-segment-${id}`;

    const stateWithTinyAssets = (state: State): State => ({
      ...state,
      accounts: {
        ...state.accounts,
        active: [mockBitcoinCurrency, mockEthereumCurrency, mockCardanoCurrency, litecoin].map(
          (currency, index) => ({
            ...createMockAccount(currency, `account-${index}`),
            balance: oneCoin(currency),
          }),
        ),
      },
      settingsCurrency: { counterValue: "USD" },
      countervalues: {
        ...state.countervalues,
        rates: importCountervalues(
          {
            status: {},
            [pairId({ from: mockBitcoinCurrency, to: usd })]: { latest: 60000 },
            [pairId({ from: mockEthereumCurrency, to: usd })]: { latest: 40000 },
            [pairId({ from: mockCardanoCurrency, to: usd })]: { latest: 60 },
            [pairId({ from: litecoin, to: usd })]: { latest: 40 },
          },
          countervaluesTestUserSettings,
        ),
      },
    });

    it("should group the assets below 0.1% into one others segment", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      expect(await screen.findByTestId(segmentId("others"))).toBeVisible();
      expect(screen.getByTestId(segmentId(mockBitcoinCurrency.id))).toBeVisible();
      expect(screen.getByTestId(segmentId(mockEthereumCurrency.id))).toBeVisible();
      expect(screen.queryByTestId(segmentId(mockCardanoCurrency.id))).toBeNull();
      expect(screen.queryByTestId(segmentId(litecoin.id))).toBeNull();
    });

    it("should list the grouped assets as one other row", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      expect(await screen.findByTestId(rowId("others"))).toBeVisible();
      expect(screen.queryByTestId(rowId(mockCardanoCurrency.id))).toBeNull();
      expect(screen.queryByTestId(rowId(litecoin.id))).toBeNull();
    });

    it("should show the number of grouped assets and their total value on the other row", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      const otherRow = await screen.findByTestId(rowId("others"));

      expect(within(otherRow).getByText("Other")).toBeVisible();
      expect(within(otherRow).getByText("2 assets")).toBeVisible();
      expect(within(otherRow).getByText("$100.00")).toBeVisible();
    });

    it("should highlight the other row and dim the others when others is selected", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      await user.press(await screen.findByTestId(segmentId("others")));

      expect(screen.getByTestId(rowId("others"))).not.toHaveStyle({ opacity: 0.4 });
      expect(screen.getByTestId(rowId(mockBitcoinCurrency.id))).toHaveStyle({ opacity: 0.4 });
      expect(screen.getByTestId(rowId(mockEthereumCurrency.id))).toHaveStyle({ opacity: 0.4 });
    });

    it("should have the center of others open the other assets page", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      await user.press(await screen.findByTestId(segmentId("others")));
      await user.press(screen.getByTestId("detailed-allocation-active-center"));

      expect(screen.getByTestId("bottom-sheet-header-title")).toHaveTextContent("Other");
      expect(screen.getByTestId(rowId(mockCardanoCurrency.id))).toBeVisible();
      expect(screen.getByTestId(rowId(litecoin.id))).toBeVisible();
    });

    it("should only list the grouped assets on the other assets page", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      await user.press(await screen.findByTestId(segmentId("others")));
      await user.press(screen.getByTestId("detailed-allocation-active-center"));

      expect(screen.queryByTestId(rowId(mockBitcoinCurrency.id))).toBeNull();
      expect(screen.queryByTestId(rowId("others"))).toBeNull();
      expect(screen.queryByTestId("donut-chart")).toBeNull();
    });

    it("should come back to the allocation with others still selected", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });
      await user.press(await screen.findByTestId(segmentId("others")));
      await user.press(screen.getByTestId("detailed-allocation-active-center"));

      await user.press(screen.getByTestId("bottom-sheet-header-back-button"));

      expect(screen.getByTestId("bottom-sheet-header-title")).toHaveTextContent("Asset allocation");
      expect(screen.getByTestId("detailed-allocation-active-name")).toHaveTextContent("Other");
      expect(screen.getByTestId(rowId(mockBitcoinCurrency.id))).toBeVisible();
    });

    it("should open the asset detail when a grouped asset is pressed", async () => {
      const { user } = render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });
      await user.press(await screen.findByTestId(segmentId("others")));
      await user.press(screen.getByTestId("detailed-allocation-active-center"));

      await user.press(screen.getByTestId(rowId(mockCardanoCurrency.id)));

      expect(mockOnClose).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.AssetDetail, {
        screen: ScreenName.AssetDetail,
        params: { currencyId: mockCardanoCurrency.id, source: "detailed_allocation" },
      });
    });

    it("should not offer the back button on the allocation", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: stateWithTinyAssets,
      });

      await screen.findByTestId(segmentId("others"));

      expect(screen.queryByTestId("bottom-sheet-header-back-button")).toBeNull();
    });
  });

  describe("analytics", () => {
    const sheet = (isOpen: boolean) => <DetailedAllocation isOpen={isOpen} onClose={mockOnClose} />;

    it("should not track the page while the sheet is closed", () => {
      render(sheet(false), { overrideInitialState: mockStateWithAccounts });

      expect(trackPage).not.toHaveBeenCalled();
    });

    it("should track the allocation page when the sheet opens", () => {
      render(sheet(true), { overrideInitialState: mockStateWithAccounts });

      expect(trackPage).toHaveBeenCalledTimes(1);
      expect(trackPage).toHaveBeenCalledWith(
        expect.objectContaining({ category: "Analytics", name: "Allocation" }),
        expect.anything(),
      );
    });

    it("should track the allocation page again each time the sheet reopens", () => {
      const { rerender } = render(sheet(false), { overrideInitialState: mockStateWithAccounts });

      rerender(sheet(true));
      rerender(sheet(false));
      rerender(sheet(true));

      expect(trackPage).toHaveBeenCalledTimes(2);
    });
  });

  describe("safe area", () => {
    const DEVICE_BOTTOM_INSET = 34;
    const deviceMetrics = {
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 47, left: 0, right: 0, bottom: DEVICE_BOTTOM_INSET },
    };

    it("should end the list with the bottom inset of the device plus 24", () => {
      render(
        <SafeAreaProvider initialMetrics={deviceMetrics}>
          <DetailedAllocation isOpen onClose={mockOnClose} />
        </SafeAreaProvider>,
        { overrideInitialState: mockStateWithAccounts },
      );

      expect(screen.UNSAFE_getByType(FlatList).props.contentContainerStyle).toEqual(
        expect.objectContaining({ paddingBottom: DEVICE_BOTTOM_INSET + 24 }),
      );
    });
  });

  describe("blacklisted tokens", () => {
    const mockStateWithBlacklistedToken = (state: State): State => {
      const mockEthAccountWithUSDC = createMockEthAccountWithUSDC();
      return {
        ...state,
        accounts: { ...state.accounts, active: [mockEthAccountWithUSDC] },
        settings: state.settings,
        settingsCurrency: { counterValue: "USD" },
        settingsAssetManagement: {
          ...state.settingsAssetManagement,
          blacklistedTokenIds: [usdcToken.id],
        },
      };
    };
    const mockStateWithNonBlacklistedToken = (state: State): State => {
      const mockEthAccountWithUSDC = createMockEthAccountWithUSDC();
      return {
        ...state,
        accounts: { ...state.accounts, active: [mockEthAccountWithUSDC] },
        settings: state.settings,
        settingsCurrency: { counterValue: "USD" },
        settingsAssetManagement: { ...state.settingsAssetManagement, blacklistedTokenIds: [] },
      };
    };

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("should display a token that is not blacklisted", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithNonBlacklistedToken,
      });

      expect(await screen.findByText(usdcToken.name)).toBeVisible();
    });

    it("should not display a blacklisted token in the distribution list", async () => {
      render(<DetailedAllocation isOpen onClose={mockOnClose} />, {
        overrideInitialState: mockStateWithBlacklistedToken,
      });

      expect(await screen.findByText(/Ethereum/i)).toBeVisible();
      expect(screen.queryByText(usdcToken.name)).toBeNull();
    });
  });
});
