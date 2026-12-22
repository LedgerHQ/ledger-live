import React from "react";
import { Keyboard, Platform, TextInput, type KeyboardEvent } from "react-native";
import { act, render, screen } from "@tests/test-renderer";
import QueuedDrawer from "..";
import QueuedBottomSheetsProvider from "../QueuedBottomSheetsProvider";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useIsFocused: () => true,
}));

const KEYBOARD_HEIGHT = 300;

function renderOpenDrawer() {
  render(
    <QueuedBottomSheetsProvider>
      <QueuedDrawer isForcingToBeOpened title="Custom validator">
        <TextInput placeholder="Enter validator address" />
      </QueuedDrawer>
    </QueuedBottomSheetsProvider>,
  );
}

describe("QueuedDrawer with the keyboard open", () => {
  const keyboardListeners = new Map<string, (event: KeyboardEvent) => void>();

  beforeEach(() => {
    keyboardListeners.clear();
    jest.spyOn(Keyboard, "addListener").mockImplementation((event, listener) => {
      keyboardListeners.set(event, listener);
      return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function showKeyboard() {
    act(() => {
      keyboardListeners.get("keyboardDidShow")?.({
        endCoordinates: { height: KEYBOARD_HEIGHT },
      } as KeyboardEvent);
    });
  }

  function hideKeyboard() {
    act(() => {
      keyboardListeners.get("keyboardDidHide")?.({} as KeyboardEvent);
    });
  }

  it.each([25, 30, 34])(
    "lifts the sheet above the keyboard on edge-to-edge Android API %i",
    apiLevel => {
      jest.replaceProperty(Platform, "OS", "android");
      jest.spyOn(Platform, "Version", "get").mockReturnValue(apiLevel);
      renderOpenDrawer();

      showKeyboard();

      expect(screen.getByTestId("drawer-sheet-frame")).toHaveStyle({
        paddingBottom: KEYBOARD_HEIGHT,
      });
    },
  );

  it.each([35, 36])(
    "leaves the sheet to the window that Android API %i pans for the keyboard",
    apiLevel => {
      jest.replaceProperty(Platform, "OS", "android");
      jest.spyOn(Platform, "Version", "get").mockReturnValue(apiLevel);
      renderOpenDrawer();

      showKeyboard();

      expect(screen.getByTestId("drawer-sheet-frame")).toHaveStyle({ paddingBottom: 0 });
    },
  );

  it.each([25, 30, 34])(
    "lifts a sheet that opens while the keyboard is already up on Android API %i",
    apiLevel => {
      jest.replaceProperty(Platform, "OS", "android");
      jest.spyOn(Platform, "Version", "get").mockReturnValue(apiLevel);
      jest.spyOn(Keyboard, "isVisible").mockReturnValue(true);
      jest.spyOn(Keyboard, "metrics").mockReturnValue({
        screenX: 0,
        screenY: 500,
        width: 400,
        height: KEYBOARD_HEIGHT,
      });

      renderOpenDrawer();

      expect(screen.getByTestId("drawer-sheet-frame")).toHaveStyle({
        paddingBottom: KEYBOARD_HEIGHT,
      });
    },
  );

  it("drops the lift once the Android keyboard hides", () => {
    jest.replaceProperty(Platform, "OS", "android");
    jest.spyOn(Platform, "Version", "get").mockReturnValue(30);
    renderOpenDrawer();
    showKeyboard();

    hideKeyboard();

    expect(screen.getByTestId("drawer-sheet-frame")).toHaveStyle({ paddingBottom: 0 });
  });

  it("leaves the iOS keyboard to the drawer content, which lifts itself", () => {
    jest.replaceProperty(Platform, "OS", "ios");
    renderOpenDrawer();

    showKeyboard();

    expect(screen.getByTestId("drawer-sheet-frame")).toHaveStyle({ paddingBottom: 0 });
  });
});
