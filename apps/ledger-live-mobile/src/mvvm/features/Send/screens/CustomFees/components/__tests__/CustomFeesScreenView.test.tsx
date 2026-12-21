import React from "react";
import { Platform } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { KEYBOARD_TOP, contentBottomWithKeyboard, mockKeyboardEvents } from "@tests/keyboard";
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

    const contentBottom = await contentBottomWithKeyboard(
      screen.getByText("Confirm"),
      showKeyboard,
    );

    expect(contentBottom).toBeLessThanOrEqual(KEYBOARD_TOP);
  });
});
