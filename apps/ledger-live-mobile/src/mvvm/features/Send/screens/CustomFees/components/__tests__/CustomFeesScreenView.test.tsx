import React from "react";
import { Platform } from "react-native";
import { render, screen, within } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import { CustomFeesScreenView } from "../CustomFeesScreenView";

jest.mock("../../../../components/SendHeader", () => ({
  SendHeader: () => null,
}));

function renderScreen() {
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
      hasCustomAssets={false}
      assetOptions={[]}
      selectedAssetId=""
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
  });

  it("keeps Confirm above the Android keyboard", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    renderScreen();

    const keyboardLift = await keyboardLiftAround(screen.getByText("Confirm"), showKeyboard);

    expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
  });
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
