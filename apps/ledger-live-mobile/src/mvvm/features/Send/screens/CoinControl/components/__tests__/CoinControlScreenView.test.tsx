import React from "react";
import { Keyboard, Platform } from "react-native";
import { fireEvent, render, screen, within } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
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

const onReview = jest.fn();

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
      onReview={onReview}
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

    const keyboardLift = await keyboardLiftAround(screen.getByText("Review"), showKeyboard);

    expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
  });
});

describe("CoinControlScreenView review", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    onReview.mockReset();
  });

  it("closes the keyboard before opening the review", () => {
    const calls: string[] = [];
    jest.spyOn(Keyboard, "dismiss").mockImplementation(() => calls.push("dismiss"));
    onReview.mockImplementation(() => calls.push("review"));
    renderScreen();

    fireEvent.press(screen.getByText("Review"));

    expect(calls).toEqual(["dismiss", "review"]);
  });
});

describe("CoinControlScreenView summary", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("pins the change and fee rows above Review while the keyboard is closed", () => {
    renderScreen();

    expect(
      within(screen.getByTestId("coin-control-form")).queryByTestId("coin-control-summary"),
    ).toBeNull();
    expect(screen.getByTestId("coin-control-summary")).toBeVisible();
  });

  it("scrolls the change and fee rows with the form while the keyboard is up", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    renderScreen();

    await showKeyboard();

    expect(
      within(screen.getByTestId("coin-control-form")).getByTestId("coin-control-summary"),
    ).toBeVisible();
  });
});

describe("CoinControlScreenView with a long coin list and the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps the keyboard open while the user drags the form towards the summary", () => {
    renderScreen();

    expect(screen.getByTestId("coin-control-form")).toHaveProp("keyboardDismissMode", "none");
  });
});

describe("CoinControlScreenView strategy drawer", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("closes the keyboard when the strategy drawer opens", () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    renderScreen();

    fireEvent.press(screen.getByRole("button", { name: /Strategy/ }));

    expect(dismiss).toHaveBeenCalledTimes(1);
  });
});
