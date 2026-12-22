import React from "react";
import { Keyboard, Platform } from "react-native";
import { fireEvent, render, screen, within } from "@tests/test-renderer";
import {
  KEYBOARD_HEIGHT,
  keyboardLiftAround,
  mockKeyboard,
  mockKeyboardEvents,
} from "@tests/keyboard";
import { CoinControlScreenView } from "../CoinControlScreenView";

jest.mock("../../../../components/SendHeader", () => ({
  SendHeader: () => null,
}));

jest.mock("../../../../components/NetworkFeesRow", () => {
  const { useState } = jest.requireActual<typeof import("react")>("react");
  const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    NetworkFeesRow: () => {
      const [isDrawerOpen, setDrawerOpen] = useState(false);
      return isDrawerOpen ? (
        <Text>Network fees drawer</Text>
      ) : (
        <Pressable onPress={() => setDrawerOpen(true)}>
          <Text>Network fees</Text>
        </Pressable>
      );
    },
  };
});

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
    expect(screen.getByTestId("coin-control-form")).toHaveProp("scrollEnabled", true);
    expect(screen.getByTestId("coin-control-scroll")).toHaveProp("scrollEnabled", false);
    expect(screen.getByTestId("coin-control-summary")).toBeVisible();
  });

  it("scrolls the change and fee rows with the form while the keyboard is up", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    renderScreen();

    await showKeyboard();

    const scroll = screen.getByTestId("coin-control-scroll");
    expect(scroll).toHaveProp("scrollEnabled", true);
    expect(within(scroll).getByTestId("coin-control-summary")).toBeVisible();
    expect(screen.getByTestId("coin-control-form")).toHaveProp("scrollEnabled", false);
  });
});

describe("CoinControlScreenView with a long coin list and the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps the keyboard open while the user drags the form towards the summary", () => {
    renderScreen();

    expect(screen.getByTestId("coin-control-form")).toHaveProp("keyboardDismissMode", "none");
    expect(screen.getByTestId("coin-control-scroll")).toHaveProp("keyboardDismissMode", "none");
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

describe("CoinControlScreenView network fees drawer", () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", "android");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps an open fee drawer open when the keyboard shows", async () => {
    const keyboard = mockKeyboard();
    renderScreen();

    fireEvent.press(screen.getByText("Network fees"));
    await keyboard.show();

    expect(screen.getByText("Network fees drawer")).toBeOnTheScreen();
  });

  it("keeps an open fee drawer open when the keyboard hides", async () => {
    const keyboard = mockKeyboard();
    renderScreen();
    await keyboard.show();

    fireEvent.press(screen.getByText("Network fees"));
    await keyboard.hide();

    expect(screen.getByText("Network fees drawer")).toBeOnTheScreen();
  });
});
