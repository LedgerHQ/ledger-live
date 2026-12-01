import { renderHook } from "@tests/test-renderer";
import { useIsDebugVisible } from "./useIsDebugVisible";

const initialDev = __DEV__;
const setDev = (isDev: boolean) => Object.assign(globalThis, { __DEV__: isDev });

afterEach(() => {
  setDev(initialDev);
});

describe("useIsDebugVisible", () => {
  it("is visible in a dev build", () => {
    setDev(true);

    const { result } = renderHook(() => useIsDebugVisible());

    expect(result.current).toBe(true);
  });

  it("is hidden in a release build until the Debug menu is unlocked", () => {
    setDev(false);

    const { result } = renderHook(() => useIsDebugVisible());

    expect(result.current).toBe(false);
  });

  it("is visible in a release build once the Debug menu is unlocked", () => {
    setDev(false);

    const { result } = renderHook(() => useIsDebugVisible(), {
      overrideInitialState: state => ({
        ...state,
        appstate: { ...state.appstate, debugMenuVisible: true },
      }),
    });

    expect(result.current).toBe(true);
  });
});
