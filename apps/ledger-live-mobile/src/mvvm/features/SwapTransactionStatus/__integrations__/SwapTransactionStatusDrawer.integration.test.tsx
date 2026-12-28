import React from "react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { render, screen, waitFor } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { useSwapTransactionStatusViewModel } from "../hooks/useSwapTransactionStatusViewModel";
import { SwapTransactionStatusDrawerWrapper } from "../components/SwapTransactionStatusDrawerWrapper";

jest.mock("../hooks/useSwapTransactionStatusViewModel", () => ({
  useSwapTransactionStatusViewModel: jest.fn(),
}));

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");
const mockedUseSwapTransactionStatusViewModel = jest.mocked(useSwapTransactionStatusViewModel);

function withSwapTransactionStatusDrawerOpen(state: State): State {
  return {
    ...state,
    swapTransactionStatusDrawer: {
      isOpen: true,
      params: {
        provider: "lifi",
        swapId: "swap-1",
      },
    },
  };
}

function withPerpsSwapTransactionStatusDrawerOpen(state: State): State {
  return {
    ...state,
    swapTransactionStatusDrawer: {
      isOpen: true,
      params: {
        provider: "lifi",
        swapId: "swap-1",
        origin: "perps",
      },
    },
  };
}

const viewModel: ReturnType<typeof useSwapTransactionStatusViewModel> = {
  sendCurrency: bitcoin,
  receiveCurrency: ethereum,
  receiveAccountCurrency: ethereum,
  createdAt: new Date("2024-01-02T15:04:00.000Z").getTime(),
  locale: "en-US",
  sendStatus: "finished",
  receiveStatus: "finished",
  sentAmount: "0.1 BTC",
  receivedAmount: "2 ETH",
  showReceivedAmountEstimated: true,
  feesAmount: "0.0001 BTC",
  receiveAccountName: "Ethereum 1",
  provider: "lifi",
  providerData: undefined,
  swapId: "swap-1",
  explorerUrl: "https://scan.li.fi/tx/hash-1",
  isStatusSectionLoading: false,
  isFooterLoading: false,
  isPerpsWithdraw: false,
  title: undefined,
  statusNotice: undefined,
};

describe("SwapTransactionStatusDrawer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseSwapTransactionStatusViewModel.mockReturnValue(viewModel);
  });

  it("should not mount drawer body while closed", () => {
    render(<SwapTransactionStatusDrawerWrapper />);

    expect(screen.queryByText("Swap BTC → ETH")).toBeNull();
    expect(mockedUseSwapTransactionStatusViewModel).not.toHaveBeenCalled();
  });

  it("should render and close the drawer from the header close action", async () => {
    const { store, user } = render(<SwapTransactionStatusDrawerWrapper />, {
      overrideInitialState: withSwapTransactionStatusDrawerOpen,
    });

    expect(await screen.findByText("Swap BTC → ETH")).toBeOnTheScreen();
    expect(screen.getByText("(Estimated)")).toBeVisible();
    expect(mockedUseSwapTransactionStatusViewModel).toHaveBeenCalledWith({
      params: { provider: "lifi", swapId: "swap-1" },
      onClose: expect.any(Function),
    });

    await user.press(screen.getByLabelText("Close"));

    await waitFor(() => {
      expect(store.getState().swapTransactionStatusDrawer).toEqual({
        isOpen: false,
        params: null,
      });
    });
    expect(screen.queryByText("Swap BTC → ETH")).toBeNull();
  });

  it("should tell where the funds are under the statuses of a failed withdraw", async () => {
    mockedUseSwapTransactionStatusViewModel.mockReturnValue({
      ...viewModel,
      isPerpsWithdraw: true,
      sendStatus: "refunded",
      receiveStatus: "refunded",
      statusNotice: "The funds are back in your Perps balance.",
    });
    render(<SwapTransactionStatusDrawerWrapper />, {
      overrideInitialState: withSwapTransactionStatusDrawerOpen,
    });

    expect(await screen.findByTestId("swap-transaction-status-notice")).toHaveTextContent(
      "The funds are back in your Perps balance.",
    );
  });

  it("should name the deposit it is funding when perps opens it", async () => {
    render(<SwapTransactionStatusDrawerWrapper />, {
      overrideInitialState: withPerpsSwapTransactionStatusDrawerOpen,
    });

    expect(await screen.findByText("Fund Perpetuals")).toBeOnTheScreen();
    expect(screen.getByText("BTC → ETH")).toBeOnTheScreen();
    expect(screen.queryByText("Swap BTC → ETH")).toBeNull();
  });

  it("should return to perps by closing the drawer over it", async () => {
    const { store, user } = render(<SwapTransactionStatusDrawerWrapper />, {
      overrideInitialState: withPerpsSwapTransactionStatusDrawerOpen,
    });

    await user.press(await screen.findByText("Return to Perps"));

    await waitFor(() => {
      expect(store.getState().swapTransactionStatusDrawer).toEqual({
        isOpen: false,
        params: null,
      });
    });
  });

  it("should offer no way back to perps when swap opens it", async () => {
    render(<SwapTransactionStatusDrawerWrapper />, {
      overrideInitialState: withSwapTransactionStatusDrawerOpen,
    });

    expect(await screen.findByText("Swap BTC → ETH")).toBeOnTheScreen();
    expect(screen.queryByText("Return to Perps")).toBeNull();
  });
});
