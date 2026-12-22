import React from "react";
import { Platform, Text } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import { render, screen } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import KeyboardView from "../KeyboardView";

jest.mock("LLM/features/Settings/components/ExperimentalHeader", () => ({
  ...jest.requireActual("LLM/features/Settings/components/ExperimentalHeader"),
  useIsExperimentalHeaderVisible: () => false,
}));

type Placement = Readonly<{ headerHeight: number; layoutTop: number; windowTop: number }>;

const BELOW_NATIVE_HEADER: Placement = { headerHeight: 120, layoutTop: 0, windowTop: 120 };
const BELOW_HEADER_IN_THE_SAME_PARENT: Placement = {
  headerHeight: 100,
  layoutTop: 100,
  windowTop: 100,
};
const WITHOUT_HEADER: Placement = { headerHeight: 0, layoutTop: 0, windowTop: 0 };

function renderKeyboardView({ headerHeight }: Placement, bottomInset?: number) {
  render(
    <HeaderHeightContext.Provider value={headerHeight}>
      <KeyboardView bottomInset={bottomInset}>
        <Text>Continue</Text>
      </KeyboardView>
    </HeaderHeightContext.Provider>,
  );
}

describe("KeyboardView with the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe.each(["android", "ios"] as const)("on %s", platform => {
    it.each([
      ["below a native header", BELOW_NATIVE_HEADER],
      ["below a header drawn in the same parent", BELOW_HEADER_IN_THE_SAME_PARENT],
      ["on a screen without a header", WITHOUT_HEADER],
    ])("lifts the content by the keyboard %s", async (_case, placement) => {
      jest.replaceProperty(Platform, "OS", platform);
      const showKeyboard = mockKeyboardEvents();
      renderKeyboardView(placement);

      const keyboardLift = await keyboardLiftAround(
        screen.getByText("Continue"),
        showKeyboard,
        placement,
      );

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
    });
  });

  it("leaves the bottom inset that the view pads itself under the keyboard", async () => {
    const homeIndicatorInset = 34;
    jest.replaceProperty(Platform, "OS", "ios");
    const showKeyboard = mockKeyboardEvents();
    renderKeyboardView(BELOW_NATIVE_HEADER, homeIndicatorInset);

    const keyboardLift = await keyboardLiftAround(
      screen.getByText("Continue"),
      showKeyboard,
      BELOW_NATIVE_HEADER,
    );

    expect(keyboardLift).toBe(KEYBOARD_HEIGHT - homeIndicatorInset);
  });
});
