import React from "react";
import { Platform, Text } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import { render, screen } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import KeyboardView from "../KeyboardView";

const HEADER_HEIGHT = 120;

jest.mock("LLM/features/Settings/components/ExperimentalHeader", () => ({
  ...jest.requireActual("LLM/features/Settings/components/ExperimentalHeader"),
  useIsExperimentalHeaderVisible: () => false,
}));

function renderKeyboardView(headerHeight?: number) {
  const content = (
    <KeyboardView>
      <Text>Continue</Text>
    </KeyboardView>
  );
  render(
    headerHeight === undefined ? (
      content
    ) : (
      <HeaderHeightContext.Provider value={headerHeight}>{content}</HeaderHeightContext.Provider>
    ),
  );
}

describe("KeyboardView with the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(["android", "ios"] as const)(
    "lifts the content by the keyboard below a header on %s",
    async platform => {
      jest.replaceProperty(Platform, "OS", platform);
      const showKeyboard = mockKeyboardEvents();
      renderKeyboardView(HEADER_HEIGHT);

      const keyboardLift = await keyboardLiftAround(
        screen.getByText("Continue"),
        showKeyboard,
        HEADER_HEIGHT,
      );

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
    },
  );

  it.each(["android", "ios"] as const)(
    "lifts the content by the keyboard on a screen without a header on %s",
    async platform => {
      jest.replaceProperty(Platform, "OS", platform);
      const showKeyboard = mockKeyboardEvents();
      renderKeyboardView();

      const keyboardLift = await keyboardLiftAround(screen.getByText("Continue"), showKeyboard);

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
    },
  );
});
