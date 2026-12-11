import React from "react";
import { render, screen } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import { StartTourToolScreen } from "./StartTourToolScreen";

const mockNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

describe("StartTourToolScreen", () => {
  beforeEach(() => mockNavigate.mockClear());

  it("lists the Product Tour, Q2 and Q3 tours", () => {
    render(<StartTourToolScreen />);

    expect(screen.getByText("Product Tour")).toBeOnTheScreen();
    expect(screen.getByText("Q2 Wallet V4 Tour (Images)")).toBeOnTheScreen();
    expect(screen.getByText("Q3 Wallet V4 Tour")).toBeOnTheScreen();
  });

  it.each([
    ["Product Tour", ScreenName.DebugProductTour],
    ["Q2 Wallet V4 Tour (Images)", ScreenName.DebugQ2WalletV4Tour],
    ["Q3 Wallet V4 Tour", ScreenName.DebugQ3WalletV4Tour],
  ])("opens the %s debug screen", async (title, screenName) => {
    const { user } = render(<StartTourToolScreen />);

    await user.press(screen.getByText(title));

    expect(mockNavigate).toHaveBeenCalledWith(screenName);
  });
});
