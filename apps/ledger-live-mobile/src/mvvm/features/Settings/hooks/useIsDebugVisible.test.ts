import { act } from "@testing-library/react-native";
import { renderHook } from "@tests/test-renderer";
import { useMobileDeveloperSettingsPort } from "../sections/developer/useMobileDeveloperSettingsPort";
import { useIsDebugVisible } from "./useIsDebugVisible";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  useRemoteLiveAppContext: () => ({ provider: "production", setProvider: jest.fn() }),
}));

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

  it("is visible in a release build once the developer tools are unlocked", () => {
    setDev(false);

    const { result } = renderHook(() => useIsDebugVisible(), {
      overrideInitialState: state => ({
        ...state,
        settings: { ...state.settings, developerToolsUnlocked: true },
      }),
    });

    expect(result.current).toBe(true);
  });

  it("is visible in a release build while an experimental setting is active", () => {
    setDev(false);

    const { result } = renderHook(() => ({
      port: useMobileDeveloperSettingsPort(),
      isVisible: useIsDebugVisible(),
    }));
    act(() => result.current.port.setValue({ key: "developerMode", value: true }));

    expect(result.current.isVisible).toBe(true);

    act(() => result.current.port.setValue({ key: "developerMode", value: false }));
  });
});
