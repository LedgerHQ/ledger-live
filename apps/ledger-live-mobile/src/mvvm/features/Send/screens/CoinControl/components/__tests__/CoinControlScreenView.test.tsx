import React from "react";
import { Platform } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { KEYBOARD_TOP, contentBottomWithKeyboard, mockKeyboardEvents } from "@tests/keyboard";
import { CoinControlScreenView } from "../CoinControlScreenView";

jest.mock("../../../../components/SendHeader", () => ({
  SendHeader: () => null,
}));

jest.mock("../../../../components/NetworkFeesRow", () => ({
  NetworkFeesRow: () => null,
}));

jest.mock("../ChangeToReturn", () => ({
  ChangeToReturn: () => null,
}));

function renderScreen() {
  render(
    <CoinControlScreenView
      utxoDisplayData={null}
      strategyOptionsWithLabels={[{ value: 0, label: "Optimized" }]}
      changeToReturn={{} as never}
      onSelectStrategy={jest.fn()}
      amountValue="0.001"
      onAmountChange={jest.fn()}
      amountError={undefined}
      strategyLabel="Strategy"
      onInfoPress={jest.fn()}
      coinToSendLabel="Coins to send"
      amountToSendLabel="Amount to send"
      networkFees={{} as never}
      reviewLabel="Review"
      reviewShowIcon
      reviewDisabled={false}
      reviewLoading={false}
      onReview={jest.fn()}
      onGetFunds={jest.fn()}
      isCustomPickingStrategy={false}
      hasAmount
    />,
  );
}

describe("CoinControlScreenView with the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps Review above the Android keyboard", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    renderScreen();

    const contentBottom = await contentBottomWithKeyboard(screen.getByText("Review"), showKeyboard);

    expect(contentBottom).toBeLessThanOrEqual(KEYBOARD_TOP);
  });
});
