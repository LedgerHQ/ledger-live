import { act, renderHook } from "@testing-library/react-native";
import { useDraggablePosition } from "./useDraggablePosition";

type GestureHandlers = {
  onMoveShouldSetPanResponder?: (event: unknown, gesture: { dx: number; dy: number }) => boolean;
  onPanResponderGrant?: () => void;
  onPanResponderRelease?: () => void;
  onPanResponderTerminate?: () => void;
};

let latestHandlers: GestureHandlers | undefined;

jest.mock("react-native", () => {
  class AnimatedValue {
    constructor(public value: number) {}
    interpolate = jest.fn(() => this);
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
    extractOffset = jest.fn();
    flattenOffset = jest.fn();
  }
  return {
    ...jest.requireActual("react-native"),
    Animated: {
      ValueXY: AnimatedValueXY,
      event: () => () => {},
    },
    PanResponder: {
      create: (handlers: GestureHandlers) => {
        latestHandlers = handlers;
        return { panHandlers: {} };
      },
    },
    useWindowDimensions: () => ({ width: 400, height: 800 }),
  };
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 10, right: 10 }),
}));

describe("useDraggablePosition", () => {
  beforeEach(() => {
    latestHandlers = undefined;
  });

  it("computes clamped initial y and maxY from screen and safe-area bounds", () => {
    const { result } = renderHook(() =>
      useDraggablePosition({ width: 40, height: 40, initialTopOffset: 80 }),
    );

    expect(result.current.y).toBe(124);
    expect(result.current.maxY).toBe(726);
    expect(latestHandlers?.onMoveShouldSetPanResponder?.({}, { dx: 4, dy: 5 })).toBe(false);
    expect(latestHandlers?.onMoveShouldSetPanResponder?.({}, { dx: 6, dy: 0 })).toBe(true);

    act(() => {
      latestHandlers?.onPanResponderGrant?.();
      latestHandlers?.onPanResponderRelease?.();
    });

    expect(result.current.y).toBe(124);
  });
});
