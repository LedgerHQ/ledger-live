import React from "react";
import { Keyboard, Platform, StyleSheet } from "react-native";
import BigNumber from "bignumber.js";
import type { CoinControlDisplayData } from "@ledgerhq/live-common/bridge/descriptor/types";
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

const COIN_COUNT = 40;

const manyCoins: CoinControlDisplayData = {
  pickingStrategyOptions: [{ value: 0, labelKey: "optimized" }],
  pickingStrategyValue: 0,
  totalExcludedUTXOS: 0,
  totalSpent: new BigNumber(0),
  utxoRows: Array.from({ length: COIN_COUNT }, (_, index) => ({
    rowKey: `utxo-${index}`,
    titleLabel: `bc1qcoin${index}…${index}`,
    formattedValue: `0.00${index} BTC`,
    excluded: false,
    exclusionReason: undefined,
    isUsedInTx: index === 0,
    unconfirmed: false,
    disabled: false,
    confirmations: 6,
  })),
};

function renderScreen({
  utxoDisplayData = null,
}: { utxoDisplayData?: CoinControlDisplayData | null } = {}) {
  render(
    <CoinControlScreenView
      utxoDisplayData={utxoDisplayData}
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

describe("CoinControlScreenView with a coin list taller than the screen", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("bounds the form to the screen so the fee summary stays visible while the keyboard is closed", () => {
    renderScreen({ utxoDisplayData: manyCoins });

    const form = screen.getByTestId("coin-control-form");
    const scroll = screen.getByTestId("coin-control-scroll");

    expect(within(form).getAllByText(/^bc1qcoin/)).toHaveLength(COIN_COUNT);
    expect(within(form).queryByTestId("coin-control-summary")).toBeNull();
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle)).toMatchObject({ flex: 1 });
    expect(StyleSheet.flatten(form.props.style)).toMatchObject({ flex: 1 });
    expect(form).toHaveProp("scrollEnabled", true);
  });

  it("lets the coins and the fee summary scroll together while the keyboard is up", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    renderScreen({ utxoDisplayData: manyCoins });

    await showKeyboard();

    const contentStyle = StyleSheet.flatten(
      screen.getByTestId("coin-control-scroll").props.contentContainerStyle,
    );
    expect(contentStyle).toMatchObject({ flexGrow: 1 });
    expect(contentStyle).not.toHaveProperty("flex");
    expect(StyleSheet.flatten(screen.getByTestId("coin-control-form").props.style)).toMatchObject({
      flexGrow: 0,
      flexShrink: 0,
    });
  });
});
