import React from "react";
import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { FloatingButton } from "./FloatingButton";

type GestureHandlers = {
  onMoveShouldSetPanResponder?: (event: unknown, gesture: { dx: number; dy: number }) => boolean;
  onPanResponderGrant?: () => void;
  onPanResponderMove?: (event: unknown, gesture: { dx: number; dy: number }) => void;
  onPanResponderRelease?: () => void;
  onPanResponderTerminate?: () => void;
};

jest.mock("react-native", () => {
  class AnimatedValue {
    constructor(public value: number) {}
    interpolate = () => this;
  }
  class AnimatedValueXY {
    x: AnimatedValue;
    y: AnimatedValue;
    constructor({ x, y }: { x: number; y: number }) {
      this.x = new AnimatedValue(x);
      this.y = new AnimatedValue(y);
    }
    setValue({ x, y }: { x: number; y: number }) {
      this.x.value = x;
      this.y.value = y;
    }
    stopAnimation(callback: (value: { x: number; y: number }) => void) {
      callback({ x: this.x.value, y: this.y.value });
    }
    extractOffset() {}
    flattenOffset() {}
  }
  return {
    ...jest.requireActual("react-native"),
    Animated: {
      View: "Animated.View",
      ValueXY: AnimatedValueXY,
      event: () => () => {},
    },
    PanResponder: {
      create: (handlers: GestureHandlers) => ({
        panHandlers: {
          onMoveShouldSetResponder: (gesture: { dx: number; dy: number }) =>
            handlers.onMoveShouldSetPanResponder?.({}, gesture),
          onResponderGrant: handlers.onPanResponderGrant,
          onResponderMove: (gesture: { dx: number; dy: number }) =>
            handlers.onPanResponderMove?.({}, gesture),
          onResponderRelease: handlers.onPanResponderRelease,
          onResponderTerminate: handlers.onPanResponderTerminate,
        },
      }),
    },
    useWindowDimensions: () => ({ width: 400, height: 800 }),
  };
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

describe("FloatingButton (native)", () => {
  it("renders children and only activates drag past the threshold", () => {
    render(
      <FloatingButton testID="floating-btn">
        <Text>Debug</Text>
      </FloatingButton>,
    );

    const wrapper = screen.getByTestId("floating-btn");
    expect(screen.getByText("Debug")).toBeTruthy();

    expect(wrapper.props.onMoveShouldSetResponder({ dx: 2, dy: 3 })).toBe(false);
    expect(wrapper.props.onMoveShouldSetResponder({ dx: 0, dy: 12 })).toBe(true);

    fireEvent(wrapper, "responderGrant");
    fireEvent(wrapper, "responderMove", { dx: 10, dy: 20 });
    fireEvent(wrapper, "responderRelease");
    fireEvent(wrapper, "responderGrant");
    fireEvent(wrapper, "responderTerminate");

    expect(screen.getByTestId("floating-btn")).toBeTruthy();
  });
});
