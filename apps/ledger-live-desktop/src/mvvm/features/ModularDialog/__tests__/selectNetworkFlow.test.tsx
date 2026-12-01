import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
import {
  arbitrumCurrency,
  baseCurrency,
  bitcoinCurrency,
  ethereumCurrency,
  scrollCurrency,
} from "../../__mocks__/useSelectAssetFlow.mock";
import { currencies, mockDomMeasurements, mockOnAssetSelected } from "../../__tests__/shared";
import ModularDialogFlowManager from "../ModularDialogFlowManager";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";

jest.mock("@ledgerhq/live-common/modularDrawer/hooks/useAcceptedCurrency", () => ({
  useAcceptedCurrency: () => mockUseAcceptedCurrency(),
}));

type CurrencyPredicate = (currency: CryptoOrTokenCurrency) => boolean;

const acceptAllCurrencies: CurrencyPredicate = () => true;
const mockUseAcceptedCurrency = jest.fn((): CurrencyPredicate => acceptAllCurrencies);

beforeEach(() => {
  mockDomMeasurements();
  mockUseAcceptedCurrency.mockImplementation(() => acceptAllCurrencies);
});

const dialogParamsMockCurrencies = {
  isOpen: true,
  dialogParams: {
    currencies: currencies.map(currency => currency.id),
    onAssetSelected: mockOnAssetSelected,
  },
};

const mixedCurrencies = [
  baseCurrency,
  arbitrumCurrency,
  scrollCurrency,
  bitcoinCurrency,
  ethereumCurrency,
];

const dialogParamsMixedCurrencies = {
  isOpen: true,
  dialogParams: {
    currencies: mixedCurrencies.map(currency => currency.id),
    onAssetSelected: mockOnAssetSelected,
  },
};

const dialogParamsWithSelectableNetworks = {
  isOpen: true,
  dialogParams: {
    selectableNetworkIds: [ethereumCurrency.id],
    onAssetSelected: mockOnAssetSelected,
  },
};

const waitForSkeletonToBeRemoved = async () => {
  // Wait for the asset list to be rendered (skeletons are replaced with actual content)
  await waitFor(() => {
    expect(screen.getByTestId("asset-selector-list-container")).toBeInTheDocument();
  });
};

describe("ModularDialogFlowManager - Select Network Flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("should render AssetSelection step with correct props", async () => {
    render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMockCurrencies },
    });

    expect(screen.getAllByText(/select asset/i)[0]).toBeVisible();

    await waitForSkeletonToBeRemoved();

    expect(screen.getByText(/ethereum/i)).toBeVisible();
    expect(screen.getByText(/bitcoin/i)).toBeVisible();
  });

  it("should call onAssetSelected when an asset is selected", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMockCurrencies },
    });

    await waitForSkeletonToBeRemoved();

    const bitcoinAsset = screen.getByText(/bitcoin/i);
    await user.click(bitcoinAsset);

    expect(mockOnAssetSelected).toHaveBeenCalledWith(bitcoinCurrency);
  });

  it("should render ineligible assets as disabled and prevent their selection", async () => {
    // Narrow the catalog so the ineligible group stays within the virtualized window.
    const displayedIds = new Set<string>([ethereumCurrency.id, bitcoinCurrency.id]);
    mockUseAcceptedCurrency.mockImplementation(() => currency => displayedIds.has(currency.id));

    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsWithSelectableNetworks },
    });

    await waitForSkeletonToBeRemoved();

    expect(screen.getByTestId("asset-selector-unavailable-assets-header")).toBeInTheDocument();

    const bitcoinAsset = screen.getByTestId("asset-item-ticker-btc");
    expect(bitcoinAsset).toHaveAttribute("aria-disabled", "true");

    await user.click(bitcoinAsset);

    expect(mockOnAssetSelected).not.toHaveBeenCalled();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Bitcoin is not supported yet");

    bitcoinAsset.parentElement?.focus();

    expect(bitcoinAsset.parentElement).toHaveFocus();
    expect(bitcoinAsset.parentElement?.tagName).toBe("BUTTON");
    expect(bitcoinAsset.parentElement).toHaveAttribute("aria-disabled", "true");
  });

  it("should allow eligible assets to reach the full network list", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsWithSelectableNetworks },
    });

    await waitForSkeletonToBeRemoved();

    const ethereumAsset = screen.getByTestId("asset-item-ticker-eth");
    expect(ethereumAsset).not.toHaveAttribute("aria-disabled", "true");

    await user.click(ethereumAsset);

    const ethereumNetwork = screen.getByTestId("network-item-name-Ethereum");
    const arbitrumNetwork = screen.getByTestId("network-item-name-Arbitrum");
    expect(arbitrumNetwork).toHaveAttribute("aria-disabled", "true");

    await user.click(arbitrumNetwork);

    expect(mockOnAssetSelected).not.toHaveBeenCalled();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Arbitrum network is not supported yet",
    );

    arbitrumNetwork.parentElement?.focus();

    expect(arbitrumNetwork.parentElement).toHaveFocus();
    expect(arbitrumNetwork.parentElement?.tagName).toBe("BUTTON");
    expect(arbitrumNetwork.parentElement).toHaveAttribute("aria-disabled", "true");

    await user.click(ethereumNetwork);

    expect(mockOnAssetSelected).toHaveBeenCalledWith(ethereumCurrency);
  });

  it("should navigate to NetworkSelection step after asset selection", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMockCurrencies },
    });

    await waitForSkeletonToBeRemoved();

    const ethereumAsset = screen.getByText(/ethereum/i);
    await user.click(ethereumAsset);

    expect(screen.getAllByText(/select network/i)[0]).toBeVisible();
    expect(screen.getByText(/ethereum/i)).toBeVisible();
    expect(screen.queryByText(/arbitrum/i)).toBeVisible();
    expect(screen.queryByText(/bitcoin/i)).not.toBeInTheDocument();
  });

  it("should call onAssetSelected after network selection", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMockCurrencies },
    });

    await waitForSkeletonToBeRemoved();

    const ethereumAsset = screen.getByText(/ethereum/i);
    await user.click(ethereumAsset);

    const arbitrumNetwork = screen.getByText(/arbitrum/i);
    await user.click(arbitrumNetwork);

    expect(mockOnAssetSelected).toHaveBeenCalledWith(arbitrumCurrency);
  });

  // This test is to ensure that we display the provider currency if the currency is not in the sortedCryptoCurrencies then display the network currencies it refers to the setAssetsToDisplay in the useMemo done inside ModularDialogFlowManager.tsx
  it("should display the provider currency if the currency is not in the sortedCryptoCurrencies then display the network currencies", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMixedCurrencies },
    });

    await waitForSkeletonToBeRemoved();

    expect(screen.queryByText(/scroll/i)).toBeNull();
    expect(screen.getByText(/bitcoin/i)).toBeVisible();

    await user.click(screen.getByText(/ethereum/i));

    expect(screen.getAllByText(/select network/i)[0]).toBeVisible();

    expect(screen.queryByText(/ethereum/i)).not.toBeNull();
    expect(screen.queryByText(/bitcoin/i)).toBeNull();

    expect(screen.getByText(/arbitrum/i)).toBeVisible();
    expect(screen.getByText(/base/i)).toBeVisible();
    expect(screen.getByText(/scroll/i)).toBeVisible();
  });

  it("should handle the search in the assetsSelection screen when I have no provider currencies but only provided currencies", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMixedCurrencies },
    });

    await waitForSkeletonToBeRemoved();

    expect(screen.queryByText(/scroll/i)).toBeNull();
    expect(screen.getByText(/bitcoin/i)).toBeVisible();

    const input = screen.getByRole("textbox");
    await user.type(input, "ethereum");

    await waitFor(
      () => {
        expect(screen.queryByText(/bitcoin/i)).not.toBeInTheDocument();
      },
      { timeout: 2000 },
    );
    await waitFor(() => expect(screen.getByText(/ethereum/i)).toBeVisible());

    await user.clear(screen.getByRole("textbox"));

    await waitFor(() => {
      expect(screen.queryByText(/bitcoin/i)).toBeVisible();
    });
    expect(screen.getByText(/ethereum/i)).toBeVisible();
  });

  it("should display the empty state when there are no assets", async () => {
    const { user } = render(<ModularDialogFlowManager />, {
      initialState: { modularDialog: dialogParamsMockCurrencies },
    });

    await waitForSkeletonToBeRemoved();

    const input = screen.getByRole("textbox");
    await user.type(input, "whatCurrencyAmI");

    await waitFor(() => expect(screen.getByText(/no assets found/i)).toBeVisible());
  });

  describe("network help", () => {
    const openNetworkStep = async (flow: string) => {
      const view = render(<ModularDialogFlowManager />, {
        initialState: { modularDialog: { ...dialogParamsMockCurrencies, flow } },
      });
      await waitForSkeletonToBeRemoved();
      await view.user.click(screen.getByText(/ethereum/i));
      return view;
    };

    it("should explain the network choice on the receive flow, the help closing back to the networks each time", async () => {
      const { user } = await openNetworkStep("receive_flow");

      expect(screen.getByTestId("receive-network-help-description")).toHaveTextContent(
        "Select the same network you're using to send your ETH. Learn more",
      );

      const networkStep = screen.getByTestId("modular-dialog-screen-NETWORK_SELECTION");
      await user.click(screen.getByRole("link", { name: "Learn more" }));
      expect(screen.getByTestId("receive-network-help")).toBeVisible();
      expect(screen.getAllByText("How to select the network?")[0]).toBeVisible();

      expect(screen.getByTestId("receive-network-help")).toHaveTextContent(
        "Ethereum exists on several networks, and they aren't interchangeable. Select the same network Ethereum will be sent on.",
      );

      await user.click(screen.getByRole("button", { name: "Go back" }));
      expect(screen.queryByTestId("receive-network-help")).not.toBeInTheDocument();
      expect(screen.getByText(/arbitrum/i)).toBeVisible();
      // The step was never mounted again: its slide-in does not replay.
      expect(screen.getByTestId("modular-dialog-screen-NETWORK_SELECTION")).toBe(networkStep);

      await user.click(screen.getByRole("link", { name: "Learn more" }));
      await user.click(screen.getByRole("button", { name: /close/i }));
      expect(screen.queryByTestId("receive-network-help")).not.toBeInTheDocument();
      expect(screen.getByText(/arbitrum/i)).toBeVisible();
    });

    it("should move the focus into the help, and back to Learn more once it closes", async () => {
      const { user } = await openNetworkStep("receive_flow");
      const learnMore = screen.getByRole("link", { name: "Learn more" });

      learnMore.focus();
      await user.keyboard("{Enter}");
      expect(screen.getByTestId("receive-network-help").parentElement).toHaveFocus();

      await user.keyboard("{Escape}");
      expect(screen.queryByTestId("receive-network-help")).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Learn more" })).toHaveFocus();
    });

    it("should not explain the network choice on another flow", async () => {
      await openNetworkStep("send");

      expect(screen.getByText(/arbitrum/i)).toBeVisible();
      expect(screen.queryByTestId("receive-network-help-description")).not.toBeInTheDocument();
    });
  });
});
