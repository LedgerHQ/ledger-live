import React, { useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  Text,
  View,
  type KeyboardEvent,
  type KeyboardEventName,
} from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useBottomSheet } from "@gorhom/bottom-sheet";
import { QueuedBottomSheet } from ".";
import { QueuedBottomSheetsProvider } from "../QueuedBottomSheetsProvider";
import { useBottomSheetBottomInset } from "../../contexts/BottomSheetBottomInsetContext";
import type { QueuedBottomSheetProps } from "./types";

const BOTTOM_INSET = 48;

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: BOTTOM_INSET, left: 0, right: 0 }),
}));

// Lumen hands back the same ref across renders. The shared passthrough mock returns a new one per
// call, which would change the identity of every callback built from it and re-run the open/close
// effect on each rerender.
const mockBottomSheetRef = { current: { present: jest.fn(), dismiss: jest.fn() } };
jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const passthrough = jest.requireActual("@ledgerhq/lumen-ui-rnative");
  return new Proxy(passthrough, {
    get: (target, prop) =>
      prop === "useBottomSheetRef" ? () => mockBottomSheetRef : target[prop as keyof typeof target],
  });
});

describe("QueuedBottomSheet (native)", () => {
  it("closes from inside the sheet, and keeps closing, once it is no longer requested", () => {
    jest.useFakeTimers();
    try {
      const { close } = useBottomSheet() as unknown as { close: jest.Mock };
      close.mockClear();
      const { rerender, unmount } = render(
        <QueuedBottomSheetsProvider>
          <QueuedBottomSheet testID="sheet" isRequestingToBeOpened>
            <View testID="sheet-content" />
          </QueuedBottomSheet>
        </QueuedBottomSheetsProvider>,
      );

      expect(close).not.toHaveBeenCalled();

      rerender(
        <QueuedBottomSheetsProvider>
          <QueuedBottomSheet testID="sheet" isRequestingToBeOpened={false}>
            <View testID="sheet-content" />
          </QueuedBottomSheet>
        </QueuedBottomSheetsProvider>,
      );

      expect(close).toHaveBeenCalledTimes(1);

      act(() => {
        jest.advanceTimersByTime(200);
      });

      expect(close).toHaveBeenCalledTimes(2);
      unmount();
    } finally {
      jest.useRealTimers();
    }
  });

  it("does not close a sheet that was never requested", () => {
    const { close } = useBottomSheet() as unknown as { close: jest.Mock };
    close.mockClear();

    render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened={false}>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(close).not.toHaveBeenCalled();
  });

  it("renders its children inside the bottom sheet", () => {
    const { getByTestId } = render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(getByTestId("sheet")).toBeTruthy();
    expect(getByTestId("sheet-content")).toBeTruthy();
  });

  it("keeps its content reachable for VoiceOver and XCUITest on iOS", () => {
    render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(screen.getByTestId("sheet")).toHaveProp("accessible", false);
  });

  it("replaces the outgoing sheet during a hand-off", () => {
    const { getByTestId } = render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(getByTestId("sheet")).toHaveProp("stackBehavior", "replace");
  });

  it("hands a footer to gorhom's footer slot, which keeps it above the keyboard", () => {
    const { getByTestId, rerender } = render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened footer={<View testID="cta" />}>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    const footerComponent = getByTestId("sheet").props.footerComponent;
    expect(footerComponent).toEqual(expect.any(Function));

    rerender(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet
          testID="sheet"
          isRequestingToBeOpened
          footer={<View testID="updated-cta" />}
        >
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(getByTestId("sheet").props.footerComponent).toBe(footerComponent);
  });

  // gorhom renders the footer under a portal host mounted above the app, so the slot cannot reach
  // the sheet through context. Rendering it detached from the sheet reproduces that.
  it("delivers the footer to a slot rendered outside the sheet's own tree", () => {
    const { getByTestId, rerender } = render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened footer={<View testID="cta" />}>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    const FooterComponent = getByTestId("sheet").props.footerComponent;
    const detachedSlot = render(<FooterComponent />);

    expect(detachedSlot.getByTestId("cta")).toBeTruthy();

    rerender(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet
          testID="sheet"
          isRequestingToBeOpened
          footer={<View testID="updated-cta" />}
        >
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(detachedSlot.getByTestId("updated-cta")).toBeTruthy();
  });

  it("leaves the footer slot unused when the footer is null", () => {
    const { getByTestId } = render(
      <QueuedBottomSheetsProvider>
        <QueuedBottomSheet testID="sheet" isRequestingToBeOpened footer={null}>
          <View testID="sheet-content" />
        </QueuedBottomSheet>
      </QueuedBottomSheetsProvider>,
    );

    expect(getByTestId("sheet").props.footerComponent).toBeUndefined();
  });

  describe("bottom inset left to the content", () => {
    const originalOS = Platform.OS;

    afterEach(() => {
      Platform.OS = originalOS;
    });

    // The Android spacer is a sibling of the content, so dynamic sizing — which measures the
    // content alone — never makes room for it and the sheet still has to pad itself.
    it.each([
      { os: "ios", enableDynamicSizing: true, inset: BOTTOM_INSET },
      { os: "android", enableDynamicSizing: true, inset: BOTTOM_INSET },
      { os: "android", enableDynamicSizing: false, inset: 0 },
    ] as const)("leaves $inset on $os, dynamically sized: $enableDynamicSizing", testCase => {
      Platform.OS = testCase.os;

      expect(renderContentBottomInset({ enableDynamicSizing: testCase.enableDynamicSizing })).toBe(
        testCase.inset,
      );
    });

    describe("while the keyboard is up", () => {
      const KEYBOARD_HEIGHT = 320;
      const listeners = new Map<string, (event: KeyboardEvent) => void>();
      const originalKeyboardMetrics = Keyboard.metrics;
      const openKeyboardMetrics = () => ({
        height: KEYBOARD_HEIGHT,
        screenX: 0,
        screenY: 0,
        width: 0,
      });

      beforeEach(() => {
        listeners.clear();
        Platform.OS = "android";
        jest.spyOn(Keyboard, "addListener").mockImplementation(((
          event: KeyboardEventName,
          listener: (event: KeyboardEvent) => void,
        ) => {
          listeners.set(event, listener);
          return { remove: jest.fn() };
        }) as unknown as typeof Keyboard.addListener);
      });

      afterEach(() => {
        jest.restoreAllMocks();
        restoreAndroidApiLevel();
        Keyboard.metrics = originalKeyboardMetrics;
      });

      function showKeyboard() {
        const event = { endCoordinates: { height: KEYBOARD_HEIGHT } } as KeyboardEvent;
        act(() => {
          listeners.get("keyboardWillShow")?.(event);
        });
        Keyboard.metrics = openKeyboardMetrics;
        act(() => {
          listeners.get("keyboardDidShow")?.(event);
        });
      }

      function hideKeyboard() {
        act(() => {
          listeners.get("keyboardWillHide")?.({} as KeyboardEvent);
        });
        Keyboard.metrics = () => undefined;
        act(() => {
          listeners.get("keyboardDidHide")?.({} as KeyboardEvent);
        });
      }

      it("adds the keyboard height to a dynamically sized sheet that the edge-to-edge window leaves under it", () => {
        mockAndroidApiLevel(35);
        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        showKeyboard();
        expect(readInset()).toBe(BOTTOM_INSET + KEYBOARD_HEIGHT);

        hideKeyboard();
        expect(readInset()).toBe(BOTTOM_INSET);
      });

      it("adds the height of a keyboard already open when the sheet mounts", () => {
        mockAndroidApiLevel(35);
        Keyboard.metrics = openKeyboardMetrics;

        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        expect(readInset()).toBe(BOTTOM_INSET + KEYBOARD_HEIGHT);
      });

      it("adds the height of the open keyboard once the sheet drops its footer", () => {
        mockAndroidApiLevel(35);
        Keyboard.metrics = openKeyboardMetrics;
        const { rerender } = render(<InsetProbeSheet footer={<View />} />);
        expect(probedInset()).toBe(0);

        rerender(<InsetProbeSheet footer={null} />);

        expect(probedInset()).toBe(BOTTOM_INSET + KEYBOARD_HEIGHT);
      });

      it("leaves the room to the window that still shrinks for the keyboard before Android 15", () => {
        mockAndroidApiLevel(34);
        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        showKeyboard();

        expect(readInset()).toBe(BOTTOM_INSET);
        expect(listeners.size).toBe(0);
      });

      it.each([
        {
          os: "android",
          sheet: "with a footer, which rises on its own",
          hasFooter: true,
          dynamic: true,
        },
        { os: "android", sheet: "on fixed snap points", hasFooter: false, dynamic: false },
        {
          os: "ios",
          sheet: "with a footer, which rises on its own",
          hasFooter: true,
          dynamic: true,
        },
        { os: "ios", sheet: "on fixed snap points", hasFooter: false, dynamic: false },
      ] as const)("leaves the inset unchanged on an $os sheet $sheet", testCase => {
        Platform.OS = testCase.os;
        mockAndroidApiLevel(35);
        const footer = testCase.hasFooter ? <View /> : undefined;
        const enableDynamicSizing = testCase.dynamic;
        const readInset = renderContentBottomInsetProbe({ footer, enableDynamicSizing });
        const insetWithoutKeyboard = readInset();

        showKeyboard();

        expect(readInset()).toBe(insetWithoutKeyboard);
        expect(listeners.size).toBe(0);
      });

      it("grows a dynamically sized sheet over the iOS keyboard, which covers the bottom safe area", () => {
        Platform.OS = "ios";
        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        showKeyboard();
        expect(readInset()).toBe(KEYBOARD_HEIGHT);

        hideKeyboard();
        expect(readInset()).toBe(BOTTOM_INSET);
      });

      it("grows the sheet as the iOS keyboard starts to rise, before the focused input can be squeezed", () => {
        Platform.OS = "ios";
        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        act(() => {
          listeners.get("keyboardWillShow")!({
            endCoordinates: { height: KEYBOARD_HEIGHT },
          } as KeyboardEvent);
        });
        expect(readInset()).toBe(KEYBOARD_HEIGHT);

        act(() => {
          listeners.get("keyboardWillHide")!({} as KeyboardEvent);
        });
        expect(readInset()).toBe(BOTTOM_INSET);
      });

      it("keeps updating a sheet after another sheet sharing the keyboard listeners unmounts", () => {
        Platform.OS = "ios";
        const { unmount } = render(<InsetProbeSheet />);
        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });
        const keyboardSubscriptionCount = jest.mocked(Keyboard.addListener).mock.calls.length;

        unmount();
        showKeyboard();

        expect(readInset()).toBe(KEYBOARD_HEIGHT);
        expect(keyboardSubscriptionCount).toBe(4);
      });

      it("follows the iOS keyboardDidShow when no keyboardWillShow came", () => {
        Platform.OS = "ios";
        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        act(() => {
          listeners.get("keyboardDidShow")!({
            endCoordinates: { height: KEYBOARD_HEIGHT },
          } as KeyboardEvent);
        });

        expect(readInset()).toBe(KEYBOARD_HEIGHT);
      });

      it("keeps the bottom safe area under an iOS keyboard shorter than it", () => {
        Platform.OS = "ios";
        Keyboard.metrics = () => ({ height: BOTTOM_INSET / 2, screenX: 0, screenY: 0, width: 0 });

        const readInset = renderContentBottomInsetProbe({ enableDynamicSizing: true });

        expect(readInset()).toBe(BOTTOM_INSET);
      });
    });

    it("leaves nothing when the footer already pads over the area", () => {
      expect(renderContentBottomInset({ enableDynamicSizing: true, footer: <View /> })).toBe(0);
    });

    it("does not add bottom space when the content already has it", () => {
      Platform.OS = "android";

      renderSheet({ enableDynamicSizing: true, contentHasBottomSpace: true });

      expect(screen.queryByTestId("queued-bottom-sheet-bottom-space")).toBeNull();
    });

    it("still adds bottom space when the content does not have it", () => {
      Platform.OS = "android";

      renderSheet({ enableDynamicSizing: true });

      expect(screen.getByTestId("queued-bottom-sheet-bottom-space")).toBeVisible();
    });
  });

  describe("content handed over while the previous presentation is still closing", () => {
    // Mirrors a consumer that drops its request on close and re-requests on the next tap.
    function ReopenableSheet({ keepContentWhileClosed = false }) {
      const [isOpen, setIsOpen] = useState(true);
      const showContent = isOpen || keepContentWhileClosed;

      return (
        <QueuedBottomSheetsProvider>
          <Pressable testID="reopen" onPress={() => setIsOpen(true)} />
          <QueuedBottomSheet
            testID="sheet"
            isRequestingToBeOpened={isOpen}
            onClose={() => setIsOpen(false)}
            footer={showContent ? <View testID="cta" /> : null}
          >
            {showContent ? <View testID="sheet-content" /> : null}
          </QueuedBottomSheet>
        </QueuedBottomSheetsProvider>
      );
    }

    it("waits for the next presentation to mount it, footer included", () => {
      render(<ReopenableSheet />);
      expect(screen.getByTestId("sheet-content")).toBeTruthy();

      act(() => {
        screen.getByTestId("sheet").props.onHeaderClosePressed();
      });
      expect(screen.queryByTestId("sheet-content")).toBeNull();

      // Re-tapped while gorhom is still animating the outgoing sheet closed.
      fireEvent.press(screen.getByTestId("reopen"));
      expect(screen.queryByTestId("sheet-content")).toBeNull();
      expect(screen.getByTestId("sheet").props.footerComponent).toBeUndefined();

      act(() => {
        screen.getByTestId("sheet").props.onDismiss();
      });
      expect(screen.getByTestId("sheet-content")).toBeTruthy();
      expect(screen.getByTestId("sheet").props.footerComponent).toEqual(expect.any(Function));
    });

    it("keeps the content of a sheet closed from the backdrop until it is gone", () => {
      render(<ReopenableSheet />);

      act(() => {
        screen.getByTestId("sheet").props.onBackdropPress();
      });

      expect(screen.getByTestId("sheet-content")).toBeTruthy();
      expect(screen.getByTestId("sheet").props.footerComponent).toEqual(expect.any(Function));
    });

    it("leaves content the consumer keeps through a close alone", () => {
      render(<ReopenableSheet keepContentWhileClosed />);

      act(() => {
        screen.getByTestId("sheet").props.onHeaderClosePressed();
      });

      expect(screen.getByTestId("sheet-content")).toBeTruthy();
      expect(screen.getByTestId("sheet").props.footerComponent).toEqual(expect.any(Function));
    });

    it("keeps what the outgoing sheet shows until the next presentation", () => {
      function AlwaysRenderedSheet() {
        const [isOpen, setIsOpen] = useState(true);

        return (
          <QueuedBottomSheetsProvider>
            <Pressable testID="reopen" onPress={() => setIsOpen(true)} />
            <QueuedBottomSheet
              testID="sheet"
              isRequestingToBeOpened={isOpen}
              onClose={() => setIsOpen(false)}
              footer={<View testID="cta" />}
            >
              <View testID={isOpen ? "sheet-content" : "closed-content"} />
            </QueuedBottomSheet>
          </QueuedBottomSheetsProvider>
        );
      }
      render(<AlwaysRenderedSheet />);

      act(() => {
        screen.getByTestId("sheet").props.onHeaderClosePressed();
      });
      fireEvent.press(screen.getByTestId("reopen"));
      expect(screen.getByTestId("closed-content")).toBeTruthy();
      expect(screen.queryByTestId("sheet-content")).toBeNull();
      expect(screen.getByTestId("sheet").props.footerComponent).toEqual(expect.any(Function));

      act(() => {
        screen.getByTestId("sheet").props.onDismiss();
      });
      expect(screen.getByTestId("sheet-content")).toBeTruthy();
    });
  });

  // Keeping gorhom off the Android keyboard leaves the footer free to rise over it on its own,
  // without the two offsets stacking. See QueuedBottomSheetFooter.
  it("matches the manifest, so gorhom leaves the Android keyboard to the window", () => {
    expect(renderSheet().getByTestId("sheet")).toHaveProp(
      "android_keyboardInputMode",
      "adjustResize",
    );
  });
});

const originalPlatformVersion = Object.getOwnPropertyDescriptor(Platform, "Version");

function mockAndroidApiLevel(apiLevel: number) {
  Object.defineProperty(Platform, "Version", { get: () => apiLevel, configurable: true });
}

function restoreAndroidApiLevel() {
  if (originalPlatformVersion) {
    Object.defineProperty(Platform, "Version", originalPlatformVersion);
  } else {
    delete (Platform as { Version?: unknown }).Version;
  }
}

type ContentBottomInsetProps = Readonly<{ footer?: React.ReactNode; enableDynamicSizing: boolean }>;

function renderContentBottomInset(props: ContentBottomInsetProps): number {
  return renderContentBottomInsetProbe(props)();
}

function InsetProbe() {
  return <Text testID="inset">{useBottomSheetBottomInset()}</Text>;
}

function InsetProbeSheet(props: Partial<ContentBottomInsetProps>) {
  return (
    <QueuedBottomSheetsProvider>
      <QueuedBottomSheet testID="sheet" isRequestingToBeOpened enableDynamicSizing {...props}>
        <InsetProbe />
      </QueuedBottomSheet>
    </QueuedBottomSheetsProvider>
  );
}

function probedInset(): number {
  return Number(screen.getByTestId("inset").props.children);
}

function renderContentBottomInsetProbe(props: ContentBottomInsetProps): () => number {
  render(<InsetProbeSheet {...props} />);
  return probedInset;
}

function renderSheet(props: Partial<QueuedBottomSheetProps> = {}) {
  return render(
    <QueuedBottomSheetsProvider>
      <QueuedBottomSheet testID="sheet" isRequestingToBeOpened {...props}>
        <View testID="sheet-content" />
      </QueuedBottomSheet>
    </QueuedBottomSheetsProvider>,
  );
}
