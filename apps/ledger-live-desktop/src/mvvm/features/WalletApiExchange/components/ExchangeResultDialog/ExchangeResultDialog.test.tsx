import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { getSwapProvider } from "@ledgerhq/live-common/exchange/providers/swap";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { track, trackPage } from "@shared/analytics";
import { render, screen, waitFor } from "tests/testSetup";
import { selectSwapTransactionStatusDialogParams } from "LLD/features/SwapTransactionStatusDialog/swapTransactionStatusDialog";
import { exchangeRequest } from "LLD/features/WalletApiExchange/utils/exchangeRequest.mock";
import { openURL } from "~/renderer/linking";
import { ExchangeResultDialog } from ".";

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));
jest.mock("@ledgerhq/live-common/exchange/providers/swap", () => ({
  getSwapProvider: jest.fn(async () => ({ supportUrl: "https://provider.test/support" })),
}));

function History() {
  const { state } = useLocation();
  return <h1>History: {state.swapId}</h1>;
}

describe("ExchangeResultDialog", () => {
  it("should show the swap receipt and track the original request once", async () => {
    const request = {
      ...exchangeRequest(),
      sponsored: false,
      isEmbeddedSwap: true,
      swapEntryPoint: "portfolio",
      sourceCurrencyCategory: ["native"],
      targetCurrencyCategory: ["crypto"],
    };
    const { user } = render(<ExchangeResultDialog request={request} onClose={jest.fn()} />);
    expect(screen.getByTestId("swap-completed-message")).toHaveTextContent(
      "Transaction broadcast successfully",
    );
    expect(screen.getByTestId("swap-completed-description")).toHaveTextContent("send your Bitcoin");
    expect(screen.getByText("#swap-123")).toBeVisible();
    await user.click(await screen.findByRole("button", { name: /changelly support/i }));
    expect(openURL).toHaveBeenCalledWith("https://provider.test/support");
    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith(
      {
        category: "swap",
        name: "ModalStep-finished",
        props: expect.objectContaining({
          flow: "swap",
          provider: "changelly",
          sourceCurrency: "Ethereum",
          targetCurrency: "Bitcoin",
          sponsored: "false",
          isEmbeddedSwap: "true",
          swapEntryPoint: "portfolio",
          sourceCurrencyCategory: ["native"],
          targetCurrencyCategory: ["crypto"],
        }),
      },
      expect.anything(),
    );
  });

  it("should keep feedback available when provider support cannot load", async () => {
    jest.mocked(getSwapProvider).mockRejectedValueOnce(new Error("unavailable"));
    const { user } = render(
      <ExchangeResultDialog request={exchangeRequest()} onClose={jest.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Tell us about your experience" }));
    expect(track).toHaveBeenCalledWith("button_clicked", {
      flow: "swap",
      page: "ModalStep-finished",
      button: "FeedbackForm",
    });
    expect(openURL).toHaveBeenCalledWith("https://form.typeform.com/to/FIHc3fk2#source=desktop");
    expect(screen.queryByRole("button", { name: /changelly support/i })).toBeNull();
  });

  it("should close and open the matching history and status without refocusing the guest", async () => {
    const guest = document.createElement("webview");
    guest.tabIndex = 0;
    document.body.append(guest);
    guest.focus();
    const refocus = jest.spyOn(guest, "focus");
    const onClose = jest.fn();
    const { user, store } = render(
      <Routes>
        <Route
          path="/"
          element={<ExchangeResultDialog request={exchangeRequest()} onClose={onClose} />}
        />
        <Route path="/swap/history" element={<History />} />
      </Routes>,
    );
    guest.remove();
    await user.click(screen.getByRole("button", { name: "See details" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("heading", { name: "History: swap-123" })).toBeVisible();
    await waitFor(() =>
      expect(selectSwapTransactionStatusDialogParams(store.getState())).toEqual({
        swapId: "swap-123",
        provider: "changelly",
      }),
    );
    expect(refocus).not.toHaveBeenCalled();
  });

  it.each([
    [ExchangeType.SELL, "sell"],
    [ExchangeType.FUND, "fund"],
  ] as const)("should show a non-swap receipt for %s and track %s", async (type, category) => {
    const onClose = jest.fn();
    const { user } = render(
      <ExchangeResultDialog request={exchangeRequest(type)} onClose={onClose} />,
    );
    expect(
      screen.getByRole("dialog", { name: "Transaction broadcast successfully" }),
    ).toBeVisible();
    expect(screen.getByText(/Your operation has been sent to the network/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "See details" })).toBeNull();
    expect(getSwapProvider).not.toHaveBeenCalled();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category, name: "ModalStep-finished" }),
      expect.anything(),
    );
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
