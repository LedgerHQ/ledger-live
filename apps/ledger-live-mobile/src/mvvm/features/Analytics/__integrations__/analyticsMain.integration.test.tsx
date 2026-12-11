import { track } from "@shared/analytics";
import React from "react";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import {
  TestNavigatorWrapper,
  createMockAccount,
  mockBitcoinCurrency,
  mockEthereumCurrency,
  mockCardanoCurrency,
} from "./shared";
import { State } from "~/reducers/types";
import { NavigatorName, ScreenName } from "~/const";
import type { Account } from "@ledgerhq/types-live";

const mockNavigate = jest.fn();

jest.mock("@ledgerhq/lumen-ui-rnative/visualization", () =>
  jest.requireActual("./mockLumenVisualization").createLumenVisualizationMock(),
);

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: jest.fn(),
  useAccountBridgeOrNull: jest.fn(),
  useAccountBridgeMany: jest.fn((accounts: Account[]) =>
    accounts.map(() => ({ isAccountEmpty: () => false })),
  ),
}));

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

describe("AnalyticsMain Integration Tests", () => {
  const swapTabRoute = {
    screen: NavigatorName.Swap,
    params: {
      screen: ScreenName.SwapTab,
      params: {},
    },
  };

  const mockState = (state: State, isExchangeEnabled: boolean = true): State => {
    const btcAccount = createMockAccount(mockBitcoinCurrency, "btc-1");
    const ethAccount = createMockAccount(mockEthereumCurrency, "eth-1");
    const adaAccount = createMockAccount(mockCardanoCurrency, "ada-1");

    return withFlagOverrides({
      ptxServiceCtaExchangeDrawer: { enabled: isExchangeEnabled },
    })({
      ...state,
      accounts: {
        ...state.accounts,
        active: [btcAccount, ethAccount, adaAccount],
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should display asset allocation title", () => {
    render(<TestNavigatorWrapper />, {
      overrideInitialState: mockState,
    });

    expect(screen.getByText(/allocation/i)).toBeVisible();
  });

  it("should display swap button", () => {
    render(<TestNavigatorWrapper />, {
      overrideInitialState: mockState,
    });

    expect(screen.getByRole("button", { name: "Swap" })).toBeVisible();
  });

  it("should not display swap button if exchange is disabled", () => {
    render(<TestNavigatorWrapper />, {
      overrideInitialState: state => mockState(state, false),
    });

    expect(screen.queryByRole("button", { name: "Swap" })).toBeNull();
  });

  it("should track and navigate to swap tab when swap button is pressed", async () => {
    const { user } = render(<TestNavigatorWrapper />, {
      overrideInitialState: mockState,
    });

    await user.press(screen.getByRole("button", { name: "Swap" }));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Swap",
      page: "Analytics",
    });

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Main, swapTabRoute, { pop: true });
  });

  it("should track and navigate to detailed allocation when allocation component is pressed", async () => {
    const { user } = render(<TestNavigatorWrapper />, {
      overrideInitialState: mockState,
    });

    await user.press(await screen.findByText(/BTC/i));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Detailed Allocation",
      page: "Analytics",
    });

    expect(mockNavigate).toHaveBeenCalledWith(ScreenName.DetailedAllocation, {
      sourceScreenName: NavigatorName.Analytics,
    });
  });
});

describe("AnalyticsMain asset allocation switch", () => {
  const withAccounts = (state: State): State => ({
    ...state,
    accounts: {
      ...state.accounts,
      active: [
        createMockAccount(mockBitcoinCurrency, "btc-1"),
        createMockAccount(mockEthereumCurrency, "eth-1"),
      ],
    },
  });

  const withRevamp = (enabled: boolean) => (state: State) =>
    withFlagOverrides({ lwmAssetAllocationRevamp: { enabled } })(withAccounts(state));

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("when the lwmAssetAllocationRevamp flag is off", () => {
    it("should show the legacy ring chart", async () => {
      render(<TestNavigatorWrapper />, { overrideInitialState: withRevamp(false) });

      expect(await screen.findByTestId("analytics-ring-chart")).toBeVisible();
      expect(screen.queryByTestId("analytics-allocations")).toBeNull();
    });
  });

  describe("when the lwmAssetAllocationRevamp flag is on", () => {
    it("should show the allocation card instead of the legacy ring chart", async () => {
      render(<TestNavigatorWrapper />, { overrideInitialState: withRevamp(true) });

      expect(await screen.findByTestId("analytics-allocations")).toBeVisible();
      expect(screen.queryByTestId("analytics-ring-chart")).toBeNull();
    });

    it("should open the sheet without leaving the screen when the card is pressed", async () => {
      const { user } = render(<TestNavigatorWrapper />, { overrideInitialState: withRevamp(true) });

      await user.press(await screen.findByText("BTC"));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Detailed Allocation",
        page: "Analytics",
      });
      expect(mockNavigate).not.toHaveBeenCalledWith(
        ScreenName.DetailedAllocation,
        expect.anything(),
      );
    });

    it("should open the sheet when the section title is pressed", async () => {
      const { user } = render(<TestNavigatorWrapper />, { overrideInitialState: withRevamp(true) });

      await user.press(await screen.findByText("Asset Allocation"));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Detailed Allocation",
        page: "Analytics",
      });
      expect(mockNavigate).not.toHaveBeenCalledWith(
        ScreenName.DetailedAllocation,
        expect.anything(),
      );
    });
  });
});
