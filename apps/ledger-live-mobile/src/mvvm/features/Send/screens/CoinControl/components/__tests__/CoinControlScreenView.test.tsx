import React from "react";
import { Keyboard, Platform, ScrollView, StyleSheet } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";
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

const mockSafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => mockSafeAreaInsets,
}));

jest.mock("LLM/features/Settings/components/ExperimentalHeader", () => ({
  ...jest.requireActual("LLM/features/Settings/components/ExperimentalHeader"),
  useIsExperimentalHeaderVisible: () => false,
}));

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

const HOME_INDICATOR_INSET = 34;
const SCREEN_TOP_IN_WINDOW = 100;

function scrollViewsAround(element: ReactTestInstance): number {
  let count = 0;
  for (let node = element.parent; node; node = node.parent) {
    if (node.type === ScrollView) count += 1;
  }
  return count;
}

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
    mockSafeAreaInsets.bottom = 0;
  });

  it.each(["android", "ios"] as const)(
    "lifts Review above the %s keyboard on a screen that starts below the status bar",
    async platform => {
      jest.replaceProperty(Platform, "OS", platform);
      mockSafeAreaInsets.bottom = HOME_INDICATOR_INSET;
      const showKeyboard = mockKeyboardEvents();
      renderScreen();

      const keyboardLift = await keyboardLiftAround(screen.getByText("Review"), showKeyboard, {
        windowTop: SCREEN_TOP_IN_WINDOW,
      });

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT - HOME_INDICATOR_INSET);
    },
  );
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

  it("pins the change and fee rows above Review, outside the scrolling coin list", () => {
    renderScreen({ utxoDisplayData: manyCoins });

    expect(scrollViewsAround(screen.getByTestId("coin-control-summary"))).toBe(0);
    expect(scrollViewsAround(screen.getByText("Review"))).toBe(0);
    expect(screen.getByTestId("coin-control-summary")).toBeVisible();
  });

  it("keeps the keyboard open while the user drags the coin list", () => {
    renderScreen();

    expect(screen.getByTestId("coin-control-form")).toHaveProp("keyboardDismissMode", "none");
    expect(screen.getByTestId("coin-control-form")).toHaveProp(
      "keyboardShouldPersistTaps",
      "handled",
    );
  });
});

describe("CoinControlScreenView coin list scrolling", () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", "android");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("scrolls the coins in one scroll view however the keyboard and the fee drawer go", async () => {
    const keyboard = mockKeyboard();
    renderScreen({ utxoDisplayData: manyCoins });
    const coinsAreInOneScrollView = () =>
      screen.getAllByText(/^bc1qcoin/).every(coin => scrollViewsAround(coin) === 1);

    expect(coinsAreInOneScrollView()).toBe(true);
    await keyboard.show();
    expect(coinsAreInOneScrollView()).toBe(true);
    fireEvent.press(screen.getByText("Network fees"));
    await keyboard.hide();

    expect(coinsAreInOneScrollView()).toBe(true);
    expect(screen.getByTestId("coin-control-form")).not.toHaveProp("scrollEnabled", false);
    expect(scrollViewsAround(screen.getByTestId("coin-control-summary"))).toBe(0);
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

  it.each([
    ["closed", false],
    ["open", true],
  ])(
    "bounds the coin list to the screen while the keyboard is %s",
    async (_keyboardState, isKeyboardOpen) => {
      jest.replaceProperty(Platform, "OS", "android");
      const keyboard = mockKeyboard();
      renderScreen({ utxoDisplayData: manyCoins });

      if (isKeyboardOpen) await keyboard.show();

      const form = screen.getByTestId("coin-control-form");
      expect(within(form).getAllByText(/^bc1qcoin/)).toHaveLength(COIN_COUNT);
      expect(StyleSheet.flatten(form.props.style)).toMatchObject({ flex: 1 });
      expect(within(form).queryByTestId("coin-control-summary")).toBeNull();
    },
  );
});
