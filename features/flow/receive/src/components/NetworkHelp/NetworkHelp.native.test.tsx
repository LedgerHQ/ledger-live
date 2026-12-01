import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { receiveTestWrapper } from "../../__tests__/receiveTestStore";
import { NetworkHelpDescription, NetworkHelpPanel } from ".";

describe("NetworkHelp (Native)", () => {
  it("should ask for the sender's network of the asset, and open the help from Learn more", async () => {
    const onLearnMore = jest.fn();
    render(<NetworkHelpDescription assetTicker="USDC" onLearnMore={onLearnMore} />, {
      wrapper: receiveTestWrapper(),
    });

    expect(screen.getByTestId("receive-network-help-description")).toHaveTextContent(
      "Select the same network you're using to send your USDC. Learn more",
    );
    await userEvent.setup().press(screen.getByRole("link", { name: "Learn more" }));
    expect(onLearnMore).toHaveBeenCalledTimes(1);
  });

  it("should explain why the network must match the sender's, for the asset", () => {
    render(<NetworkHelpPanel currencyName="USD Coin" />, { wrapper: receiveTestWrapper() });

    expect(
      screen.getByText(
        "USD Coin exists on several networks, and they aren't interchangeable. Select the same network USD Coin will be sent on. Choosing the wrong network may result in a permanent loss of funds.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("If you're unsure, consider sending a small test amount first."),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: /FAQ/ })).toBeNull();
  });
});
