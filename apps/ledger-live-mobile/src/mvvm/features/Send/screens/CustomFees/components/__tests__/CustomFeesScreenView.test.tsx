import React from "react";
import { Keyboard, Platform } from "react-native";
import { fireEvent, render, screen, within } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import { CustomFeesScreenView } from "../CustomFeesScreenView";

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

const celoFeeAssets = [
  { id: "celo", ticker: "CELO", label: "CELO", unitLabel: "Gwei" },
  { id: "cusd", ticker: "cUSD", label: "cUSD" },
];

function renderScreen({ hasCustomAssets = false } = {}) {
  render(
    <CustomFeesScreenView
      inputs={[
        {
          key: "feePerByte",
          label: "Fee per byte",
          value: "12",
          error: null,
          suggestedRange: null,
          helperLabel: null,
          helperValue: null,
        },
      ]}
      fiatLabel={null}
      fiatValue={null}
      isConfirmDisabled={false}
      onInputChange={jest.fn()}
      onInputClear={jest.fn()}
      onConfirm={jest.fn()}
      hasCustomAssets={hasCustomAssets}
      assetOptions={hasCustomAssets ? celoFeeAssets : []}
      selectedAssetId={hasCustomAssets ? "celo" : ""}
      onAssetChange={jest.fn()}
      confirmLabel="Confirm"
      suggestedLabel="Suggested"
      payFeesInLabel="Pay fees in"
    />,
  );
}

describe("CustomFeesScreenView with the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockSafeAreaInsets.bottom = 0;
  });

  it("keeps Confirm above the Android keyboard", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    renderScreen();

    const keyboardLift = await keyboardLiftAround(screen.getByText("Confirm"), showKeyboard);

    expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
  });

  it.each(["android", "ios"] as const)(
    "lifts Confirm above the %s keyboard on a screen that starts below the status bar",
    async platform => {
      const homeIndicatorInset = 34;
      jest.replaceProperty(Platform, "OS", platform);
      mockSafeAreaInsets.bottom = homeIndicatorInset;
      const showKeyboard = mockKeyboardEvents();
      renderScreen();

      const keyboardLift = await keyboardLiftAround(screen.getByText("Confirm"), showKeyboard, {
        windowTop: 100,
      });

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT - homeIndicatorInset);
    },
  );
});

describe("CustomFeesScreenView layout", () => {
  it("scrolls the fee inputs while Confirm stays pinned below them", () => {
    renderScreen();

    const fields = within(screen.getByTestId("custom-fees-fields"));

    expect(fields.getByDisplayValue("12")).toBeVisible();
    expect(fields.queryByText("Confirm")).toBeNull();
    expect(screen.getByText("Confirm")).toBeVisible();
  });
});

describe("CustomFeesScreenView fee asset drawer", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("closes the keyboard when the pay fees in drawer opens", () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    renderScreen({ hasCustomAssets: true });

    fireEvent.press(screen.getByRole("button", { name: /CELO/ }));

    expect(dismiss).toHaveBeenCalledTimes(1);
  });
});
